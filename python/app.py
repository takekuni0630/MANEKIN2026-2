# ==============================================================================
#  MANEKIN FASHION - バックエンド API サーバー (app.py)
#  Python の Web フレームワーク「Flask」と XAMPP「MySQL」をつなぎ、
#  画面HTML/JS/画像配信、HttpOnlyセッション認証、注文・カート・試着データの永続化を担当します。
# ==============================================================================

# ==============================================================================
#  1. 標準・外部ライブラリの読み込み & Flask / CORS / Cookie 初期設定
# ==============================================================================
# 環境変数（PORT番号等）やファイル操作を行う標準ライブラリ os / sys を読み込みます
import os
# 必要なモジュール（sys）を読み込みます
import sys
# JavaScript とやり取りする JSON データ形式を変換するための標準ライブラリ json を読み込みます
import json
# ランダムな英数字から重複しにくい注文番号を生成するため random を読み込みます
import random
# ランダム文字列の候補となる英大文字(A-Z)・数字(0-9)定数を使うため string を読み込みます
import string
# クーポンコードの英数字サニタイズ用に re を読み込みます
import re
# 管理者サイトからアップロードされた商品画像DataURLをバイナリ変換するため base64 を読み込みます
import base64
# 現在日時の取得・書式整形（YYYYMMDD 等）のために datetime クラスを読み込みます
from datetime import datetime
# ログインセッション用に暗号学的に安全な推測困難トークンを作る secrets を読み込みます
import secrets

# python/ 配下の共通DB設定モジュール（db_config.py）をどの起動方法（gunicorn / python）でも読めるようにします
_PYTHON_DIR = os.path.dirname(os.path.abspath(__file__))
# 条件（_PYTHON_DIR not in sys.path）が成り立つか判定し、該当する場合の処理を実行します
if _PYTHON_DIR not in sys.path:
    # 後続処理に必要なデータ整形・API補助処理を実行します
    sys.path.insert(0, _PYTHON_DIR)

# Web サーバー本体の Flask、JSON応答の jsonify、受信取得の request 等を読み込みます
# pyrefly: ignore[missing-import]
from flask import Flask, jsonify, request, send_from_directory, make_response, abort
# 別オリジン（別ポートの XAMPP や GitHub Pages 等）からの Cookie 付き API 通信を許可する CORS を読み込みます
from flask_cors import CORS
# Python から MySQL データベースへ接続・SQL 実行するライブラリ pymysql を読み込みます
import pymysql
# SQL 検索結果を番号ではなく列名（辞書形式）で受け取る DictCursor 設定を読み込みます
from pymysql.cursors import DictCursor
# 環境変数 / .env から DB接続設定を解決する共通モジュールを読み込みます
from db_config import get_db_config, get_db_display_summary, PROJECT_ROOT

# 静的配信は PROJECT_ROOT を参照する独自ルート（serve_index / serve_static）で行うため static_folder=None とします
app = Flask(__name__, static_folder=None)
# 静的ファイル（HTML/JS/CSS）のブラウザキャッシュ有効期限を 0 秒に設定し、常に最新ファイルを配信します
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0

# CORS 設定（環境変数 CORS_ORIGINS にカンマ区切りで許可オリジンを指定可能。未設定時は全オリジンを動的許可）
_cors_origins_env = (os.environ.get('CORS_ORIGINS') or '').strip()
# 条件（_cors_origins_env and _cors_origins_env != '*'）が成り立つか判定し、該当する場合の処理を実行します
if _cors_origins_env and _cors_origins_env != '*':
    # 変数・項目 _cors_origins に最新の値を代入・更新します
    _cors_origins = [o.strip() for o in _cors_origins_env.split(',') if o.strip()]
    # 後続処理に必要なデータ整形・API補助処理を実行します
    CORS(app, supports_credentials=True, origins=_cors_origins)
# 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
else:
    # 後続処理に必要なデータ整形・API補助処理を実行します
    CORS(app, supports_credentials=True)

# ブラウザの Cookie に保存するセッション鍵の名前定数です
SESSION_COOKIE_NAME = 'manekin_session'
# ログイン状態（セッションCookie）を有効維持する日数（7日間）です
SESSION_TTL_DAYS = 7

# すべての Flask レスポンスがクライアントへ返却される直前に自動実行されるフックを登録します
@app.after_request
# すべての HTTP レスポンス返却直前に割り込み、キャッシュ制御ヘッダを付ける関数です
# ==========================================================================
# 【関数】disable_api_cache(response)
# 【役割】全HTTPレスポンス返却直前にキャッシュ禁止ヘッダを付与する割り込み係
# 【具体的な処理内容】
#   ・画像配信ルート以外へ Cache-Control: no-store 等を付け、古いキャッシュ表示を防ぎます
# ==========================================================================
def disable_api_cache(response):
    # 管理者アップロード画像（/api/images/custom/）は明示キャッシュを尊重し、API・HTMLはキャッシュ禁止にします
    if not request.path.startswith('/api/images/custom/'):
        # 後続処理に必要なデータ整形・API補助処理を実行します
        response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        # 変数・項目 response.headers['Pragma'] に最新の値を代入・更新します
        response.headers['Pragma'] = 'no-cache'
        # 変数・項目 response.headers['Expires'] に最新の値を代入・更新します
        response.headers['Expires'] = '0'
    # 処理結果（response）を呼び出し元へ返却します
    return response

# ==============================================================================
#  2. MySQL データベース接続設定 & 起動時テーブル自動作成ヘルパー
# ==============================================================================
# 環境変数 / .env（未設定時はローカル XAMPP MySQL）から接続設定を取得します
DB_CONFIG = get_db_config(include_database=True, use_dict_cursor=True)

# MySQL データベースへ新しく接続を開き、失敗時は None を返す共通関数です
# ==========================================================================
# 【関数】get_db_connection()
# 【役割】MySQLデータベースへ新しい接続を開いて返す共通接続係
# 【具体的な処理内容】
#   ・db_config.get_db_config() の設定で pymysql.connect() を実行し、失敗時は None を返します
# ==========================================================================
def get_db_connection():
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 cfg に最新の値を代入・更新します
        cfg = get_db_config(include_database=True, use_dict_cursor=True)
        # 変数・項目 connection に最新の値を代入・更新します
        connection = pymysql.connect(**cfg)
        # 処理結果（connection）を呼び出し元へ返却します
        return connection
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as err:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] MySQL接続エラー ({get_db_display_summary()}): {err}")
        # 処理結果（None）を呼び出し元へ返却します
        return None

# 文字列や数値のユーザーIDを検証し、「1以上の正しい整数」なら int・不正なら None を返す関数です
# ==========================================================================
# 【関数】parse_user_id(raw_uid)
# 【役割】受け取った会員IDや商品IDが1以上の正しい整数か検証・変換する係
# 【具体的な処理内容】
#   ・正の整数なら int を返し、空値や不正値なら安全に None を返します
# ==========================================================================
def parse_user_id(raw_uid):
    # 条件式（if raw_uid is None or raw_uid == ''）が成り立つかチェックして処理を分岐します
    if raw_uid is None or raw_uid == '':
        # 有効な値が取得できなかった合図として None（空）を返します
        return None
    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # URL等で受け取ったユーザーIDが1以上の正しい整数か検証して変換します
        uid = int(raw_uid)
        # 結果（uid if uid > 0 else None）を呼び出し元へ返却します
        return uid if uid > 0 else None
    # 型変換エラー等（(TypeError, ValueError)）を捕捉した場合のフォールバック処理です
    except (TypeError, ValueError):
        # 有効な値が取得できなかった合図として None（空）を返します
        return None

# テーブル自動初期化が完了したかを記憶するキャッシュフラグ
_tables_ensured = False

# 起動時にアカウント別保存に必要なテーブル群を自動作成します
# ==========================================================================
# 【関数】ensure_account_tables()
# 【役割】起動時・初回アクセス時に必要な全MySQLテーブルと不足カラムを自動作成する係
# 【具体的な処理内容】
#   ・users / orders / closet_items / favorites / coupons / admin_* / product_reviews 等を一括確認・作成します
# ==========================================================================
def ensure_account_tables():
    # 関数内でグローバル変数（_tables_ensured）を参照・更新できるよう宣言します
    global _tables_ensured
    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # 処理結果の成否フラグとして False を呼び出し元へ返します
        return False
    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 会員マスタテーブル `users` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `users` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `name` varchar(255) NOT NULL,
                  `email` varchar(255) NOT NULL,
                  `password_hash` varchar(255) NOT NULL,
                  `points` int(11) NOT NULL DEFAULT 0,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_users_email` (`email`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 基本商品テーブル `products` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `products` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `gender` varchar(16) NOT NULL DEFAULT 'MEN',
                  `name` varchar(255) NOT NULL,
                  `category` varchar(50) NOT NULL DEFAULT 'TOPS',
                  `price` int(11) NOT NULL DEFAULT 0,
                  `image` varchar(512) DEFAULT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 注文ヘッダテーブル `orders` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `orders` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `order_no` varchar(64) NOT NULL,
                  `user_id` int(11) NOT NULL,
                  `customer_name` varchar(255) DEFAULT NULL,
                  `customer_email` varchar(255) DEFAULT NULL,
                  `postal_code` varchar(32) DEFAULT NULL,
                  `address` text DEFAULT NULL,
                  `phone` varchar(64) DEFAULT NULL,
                  `payment_method` varchar(64) DEFAULT NULL,
                  `delivery_time` varchar(64) DEFAULT NULL,
                  `subtotal` int(11) NOT NULL DEFAULT 0,
                  `shipping_fee` int(11) NOT NULL DEFAULT 0,
                  `total_amount` int(11) NOT NULL DEFAULT 0,
                  `used_points` int(11) NOT NULL DEFAULT 0,
                  `earned_points` int(11) NOT NULL DEFAULT 0,
                  `coupon_code` varchar(50) DEFAULT NULL,
                  `coupon_discount` int(11) NOT NULL DEFAULT 0,
                  `status` varchar(50) NOT NULL DEFAULT '注文受付済み',
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_order_no` (`order_no`),
                  KEY `idx_orders_user` (`user_id`),
                  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 注文明細テーブル `order_items` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `order_items` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `order_id` int(11) NOT NULL,
                  `product_id` int(11) NOT NULL DEFAULT 0,
                  `product_name` varchar(255) NOT NULL,
                  `size` varchar(20) NOT NULL DEFAULT 'M',
                  `quantity` int(11) NOT NULL DEFAULT 1,
                  `unit_price` int(11) NOT NULL DEFAULT 0,
                  `image_url` text DEFAULT NULL,
                  PRIMARY KEY (`id`),
                  KEY `idx_order_items_order` (`order_id`),
                  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 会員別マイクローゼットテーブル `closet_items` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `closet_items` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `user_id` int(11) NOT NULL,
                  `item_uid` varchar(128) NOT NULL,
                  `product_id` int(11) DEFAULT NULL,
                  `name` varchar(255) NOT NULL,
                  `category` varchar(50) NOT NULL DEFAULT 'TOPS',
                  `gender` varchar(16) NOT NULL DEFAULT 'MEN',
                  `color` varchar(64) DEFAULT '',
                  `season` varchar(64) DEFAULT 'オールシーズン',
                  `image_url` longtext DEFAULT NULL,
                  `is_owned` tinyint(1) NOT NULL DEFAULT 1,
                  `is_purchased` tinyint(1) NOT NULL DEFAULT 0,
                  `price` int(11) DEFAULT 0,
                  `purchase_date` varchar(64) DEFAULT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_closet_user_uid` (`user_id`, `item_uid`),
                  KEY `idx_closet_user` (`user_id`),
                  CONSTRAINT `fk_closet_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SHOW COLUMNS FROM `closet_items` LIKE 'gender';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `closet_items` ADD COLUMN `gender` varchar(16) NOT NULL DEFAULT 'MEN' AFTER `category`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
            # 会員別保存済みコーデテーブル `saved_outfits` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `saved_outfits` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `user_id` int(11) NOT NULL,
                  `outfit_uid` varchar(128) NOT NULL,
                  `title` varchar(255) NOT NULL DEFAULT 'マイスタイリングコーデ',
                  `date` varchar(64) DEFAULT '',
                  `comment` text DEFAULT NULL,
                  `items_json` longtext DEFAULT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_outfit_user_uid` (`user_id`, `outfit_uid`),
                  KEY `idx_outfit_user` (`user_id`),
                  CONSTRAINT `fk_outfit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 会員別カートテーブル `cart_items` が無ければ自動作成します（user_id+商品+サイズで一意制約）
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `cart_items` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `user_id` int(11) NOT NULL,
                  `product_id` int(11) NOT NULL,
                  `name` varchar(255) NOT NULL,
                  `category` varchar(50) NOT NULL DEFAULT 'TOPS',
                  `size` varchar(20) NOT NULL DEFAULT 'M',
                  `price` int(11) NOT NULL DEFAULT 0,
                  `quantity` int(11) NOT NULL DEFAULT 1,
                  `image_url` text DEFAULT NULL,
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_user_cart_item` (`user_id`, `product_id`, `size`),
                  KEY `idx_cart_user_id` (`user_id`),
                  CONSTRAINT `fk_cart_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 会員別スタジオ状態テーブル `user_studio_states` が無ければ自動作成します（着用服JSON・調整値JSON）
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `user_studio_states` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `user_id` int(11) NOT NULL,
                  `current_outfit_json` longtext DEFAULT NULL,
                  `fitting_offsets_json` longtext DEFAULT NULL,
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_studio_state_user` (`user_id`),
                  CONSTRAINT `fk_studio_state_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 会員別所持クーポン管理テーブル `user_coupons` が無ければ自動作成します（使用したら消滅）
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `user_coupons` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `user_id` int(11) NOT NULL,
                  `code` varchar(50) NOT NULL,
                  `name` varchar(255) NOT NULL,
                  `discount_rate` decimal(4,2) NOT NULL DEFAULT 0.10,
                  `discount_label` varchar(50) NOT NULL DEFAULT '1割引 (10% OFF)',
                  `is_used` tinyint(1) NOT NULL DEFAULT 0,
                  `used_at` datetime DEFAULT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  KEY `idx_coupon_user` (`user_id`),
                  CONSTRAINT `fk_coupon_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # orders テーブルに customer_name カラムが無ければ自動追加します
            cursor.execute("SHOW COLUMNS FROM `orders` LIKE 'customer_name';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `orders` ADD COLUMN `customer_name` varchar(255) DEFAULT NULL AFTER `user_id`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass

            # orders テーブルに coupon_code / coupon_discount カラムが無ければ自動追加します
            cursor.execute("SHOW COLUMNS FROM `orders` LIKE 'coupon_code';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `orders` ADD COLUMN `coupon_code` varchar(50) DEFAULT NULL AFTER `earned_points`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SHOW COLUMNS FROM `orders` LIKE 'coupon_discount';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `orders` ADD COLUMN `coupon_discount` int(11) NOT NULL DEFAULT 0 AFTER `coupon_code`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
            # お気に入り商品テーブル `favorites` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `favorites` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `user_id` int(11) NOT NULL,
                  `product_id` int(11) NOT NULL,
                  `size` varchar(10) NOT NULL DEFAULT 'M',
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  KEY `idx_fav_user` (`user_id`),
                  KEY `idx_fav_user_prod` (`user_id`, `product_id`),
                  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # favorites テーブルにお気に入り登録時の選択サイズ（XS〜XL）を保存する size カラムが無ければ自動追加します
            cursor.execute("SHOW COLUMNS FROM `favorites` LIKE 'size';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `favorites` ADD COLUMN `size` varchar(10) NOT NULL DEFAULT 'M' AFTER `product_id`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
            # HttpOnly Cookie 認証用セッション管理テーブル `user_sessions` が無ければ自動作成します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `user_sessions` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `session_token` varchar(128) NOT NULL,
                  `user_id` int(11) NOT NULL,
                  `expires_at` datetime NOT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_session_token` (`session_token`),
                  KEY `idx_session_user_id` (`user_id`),
                  KEY `idx_session_expires` (`expires_at`),
                  CONSTRAINT `fk_session_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 管理者サイト用：新規追加商品テーブル `admin_custom_products`
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_custom_products` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `gender` varchar(16) NOT NULL DEFAULT 'MEN',
                  `name` varchar(255) NOT NULL,
                  `name_en` varchar(255) NOT NULL DEFAULT '',
                  `category` varchar(32) NOT NULL DEFAULT 'TOPS',
                  `price` int(11) NOT NULL DEFAULT 0,
                  `image_url` longtext NOT NULL,
                  `is_new` tinyint(1) NOT NULL DEFAULT 1,
                  `is_featured` tinyint(1) NOT NULL DEFAULT 0,
                  `description` text DEFAULT NULL,
                  `material` varchar(255) NOT NULL DEFAULT '',
                  `sku` varchar(64) NOT NULL DEFAULT '',
                  `specs_json` text DEFAULT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`)
                ) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 管理者サイト用：おすすめ商品（PICK UP）設定テーブル `admin_featured_products`
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_featured_products` (
                  `product_id` int(11) NOT NULL,
                  `sort_order` int(11) NOT NULL DEFAULT 0,
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`product_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 管理者サイト用：クーポン配布キャンペーン履歴テーブル `admin_coupon_campaigns`
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_coupon_campaigns` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `code` varchar(50) NOT NULL,
                  `name` varchar(255) NOT NULL,
                  `discount_rate` decimal(4,2) NOT NULL DEFAULT 0.10,
                  `discount_label` varchar(64) NOT NULL DEFAULT '10% OFF',
                  `target_type` varchar(20) NOT NULL DEFAULT 'all',
                  `distributed_count` int(11) NOT NULL DEFAULT 0,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  KEY `idx_campaign_code` (`code`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 管理者サイト用：クラウド再起動でも消えない商品画像バイナリ保存テーブル `admin_product_images`
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_product_images` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `filename` varchar(128) NOT NULL,
                  `mime_type` varchar(64) NOT NULL DEFAULT 'image/png',
                  `image_data` longblob NOT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_admin_img_filename` (`filename`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 購入商品のレビュー保存テーブル `product_reviews`
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `product_reviews` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `product_id` int(11) NOT NULL,
                  `user_id` int(11) NOT NULL,
                  `user_name` varchar(255) NOT NULL DEFAULT '会員',
                  `order_no` varchar(64) NOT NULL DEFAULT '',
                  `purchased_size` varchar(16) NOT NULL DEFAULT '',
                  `rating` tinyint(4) NOT NULL DEFAULT 5,
                  `title` varchar(255) NOT NULL,
                  `comment` text NOT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_review_user_order_prod` (`user_id`, `order_no`, `product_id`),
                  KEY `idx_review_product` (`product_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SHOW COLUMNS FROM `product_reviews` LIKE 'purchased_size';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `product_reviews` ADD COLUMN `purchased_size` varchar(16) NOT NULL DEFAULT '' AFTER `order_no`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # テーブル初期化成功フラグを立てます
        _tables_ensured = True
        # 処理結果の成否フラグとして True を呼び出し元へ返します
        return True
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] テーブル初期化確認エラー: {e}")
        # 処理結果の成否フラグとして False を呼び出し元へ返します
        return False
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()


# すべてのリクエスト受信前にテーブル作成が確実に完了しているか自動チェックするフック
@app.before_request
# クライアントからの通信を受け取る直前に自動実行される初期化確認関数です
# ==========================================================================
# 【関数】auto_ensure_tables()
# 【役割】最初のリクエスト処理前にテーブル自動初期化が完了しているか保証するフック係
# 【具体的な処理内容】
#   ・未初期化なら ensure_account_tables() を1度だけ自動実行します
# ==========================================================================
def auto_ensure_tables():
    # グローバル変数 _tables_ensured を関数内で参照・更新できるように宣言します
    global _tables_ensured
    # まだテーブル作成確認が一度も完了していない場合のみチェックを実行します
    if not _tables_ensured:
        # テーブル作成・列追加関数を呼び出してデータベースを最新状態にします
        # 【関数呼出】ensure_account_tables()：会員別データ保存に必要なMySQLテーブル群と不足カラムを自動作成する
        ensure_account_tables()


# 会員に初回限定1割引クーポンを安全に付与する共通ヘルパー（SQL内の%プレースホルダ衝突を防止）
# ==========================================================================
# 【関数】grant_welcome_coupon(cursor, user_id)
# 【役割】新規会員登録直後の会員へ初回限定1割引クーポン（WELCOME10）を付与する係
# 【具体的な処理内容】
#   ・まだクーポンを持っていない会員にだけ user_coupons へ重複なしで1枚登録します
# ==========================================================================
def grant_welcome_coupon(cursor, user_id):
    # 会員IDが指定されていない（未ログインなど）の場合は何もせず終了します
    if not user_id:
        # 付与失敗を表す False を返します
        return False
    # データベース操作エラーを受け止める try ブロックを開始します
    try:
        # すでにこの会員がクーポンを持っているか件数を問い合わせます
        cursor.execute("SELECT count(*) as cnt FROM `user_coupons` WHERE `user_id` = %s;", (user_id,))
        # 件数の結果レコードを1行受け取ります
        c_cnt = cursor.fetchone()
        # まだ1枚もクーポンを持っていない（新規登録）場合のみ付与します
        if not c_cnt or c_cnt['cnt'] == 0:
            # user_coupons テーブルへ新規登録特典の1割引クーポンを登録します
            cursor.execute("""
                INSERT INTO `user_coupons` (`user_id`, `code`, `name`, `discount_rate`, `discount_label`, `is_used`, `created_at`)
                VALUES (%s, %s, %s, %s, %s, 0, NOW());
            """, (user_id, 'WELCOME10', '【初回限定】1割引クーポン (10% OFF)', 0.10, '1割引 (10% OFF)'))
            # 付与成功を表す True を返します
            return True
    # 万が一のエラー時はログを出力して安全にスルーします
    except Exception as e:
        # コンソールにエラー内容を出力します
        print(f"[!] クーポン付与スキップ: {e}")
        # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
        try:
            # テーブルが存在しない可能性に備えてテーブル作成を試みます
            # 【関数呼出】ensure_account_tables()：会員別データ保存に必要なMySQLテーブル群と不足カラムを自動作成する
            ensure_account_tables()
        # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
        except Exception:
            # 例外・条件時の処理なし（安全にスルー）を指定します
            pass
    # 付与が行われなかった場合は False を返します
    return False

# ==============================================================================
#  3. ヘルスチェック API (/api/health)
# ==============================================================================
# URL パス「/api/health」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/health', methods=['GET'])
# Flask サーバーと MySQL 接続が生きているかを確認して返すヘルスチェック GET API 関数です
# ==========================================================================
# 【関数】health_check()
# 【役割】FlaskサーバーとMySQLデータベースの稼働状態をJSONで返すヘルスチェックAPI
# 【具体的な処理内容】
#   ・MySQL接続テストを実行し、稼働状況と安全な接続先サマリーを返却します
# ==========================================================================
def health_check():
    # 変数・項目 db_summary に最新の値を代入・更新します
    db_summary = get_db_display_summary()
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "warning",
            # レスポンス／設定辞書のキー「mysql」の値を設定します
            "mysql": "disconnected",
            # レスポンス／設定辞書のキー「db_target」の値を設定します
            "db_target": db_summary,
            # レスポンス／設定辞書のキー「message」の値を設定します
            "message": f"Flaskは稼働中ですが、MySQL ({db_summary}) に接続できません。"
        # 後続処理に必要なデータ整形・API補助処理を実行します
        }), 200
    # 使い終わったMySQL接続を閉じてリソースを解放します
    conn.close()
    # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
    return jsonify({
        # レスポンス／設定辞書のキー「status」の値を設定します
        "status": "ok",
        # レスポンス／設定辞書のキー「mysql」の値を設定します
        "mysql": "connected",
        # レスポンス／設定辞書のキー「db_target」の値を設定します
        "db_target": db_summary,
        # レスポンス／設定辞書のキー「message」の値を設定します
        "message": f"Flask API & MySQL ({db_summary}) は正常に稼働しています。"
    # 後続処理に必要なデータ整形・API補助処理を実行します
    }), 200

# ==============================================================================
#  4. 注文作成（ポイント清算＋クローゼット自動追加）・注文履歴 API (/api/orders)
# ==============================================================================
# URL パス「/api/orders」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/orders', methods=['POST'])
# 新規注文を受け取り、注文登録・明細保存・クローゼット自動追加・ポイント精算・カート空化を1トランザクションで処理します
# ==========================================================================
# 【関数】create_order()
# 【役割】注文確定リクエストを1トランザクションでMySQLへ保存する注文処理API
# 【具体的な処理内容】
#   ・注文ヘッダ・明細保存、購入商品のクローゼット自動追加、クーポン消費、ポイント精算、カート空化を行います
# ==========================================================================
def create_order():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}

    # 注文者のお名前を前後の空白を除いて取得します
    customer_name = (req.get('customer_name') or '').strip()
    # 注文確認用メールアドレスを前後の空白を除いて取得します
    customer_email = (req.get('customer_email') or '').strip()
    # 配送先の郵便番号を取得します
    postal_code = (req.get('postal_code') or '').strip()
    # 配送先住所を前後の空白を除いて取得します
    address = (req.get('address') or '').strip()
    # 連絡先電話番号を取得します
    phone = (req.get('phone') or '').strip()
    # お支払い方法（未指定時は 'クレジットカード'）を取得します
    payment_method = req.get('payment_method') or 'クレジットカード'
    # 希望配送時間帯（未指定時は '指定なし'）を取得します
    delivery_time = req.get('delivery_time') or '指定なし'
    # カートに入っていた注文商品の詳細配列を受け取ります
    cart_items = req.get('items', []) or req.get('items_detail', [])
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(req.get('user_id', None))
    # フロント側から明示的に渡された注文番号（二重送信防止キー）があれば受け取ります
    provided_order_no = req.get('order_no', None)
    # 過去データの同期モードかどうかを表す真偽フラグを取得します
    is_sync = bool(req.get('sync_mode', False))

    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "ご注文には有効な会員ログインが必要です（user_idが不足または不正です）。"}), 400
    # 条件式（if not customer_name or not customer_email or not addre）が成り立つかチェックして処理を分岐します
    if not customer_name or not customer_email or not address or not cart_items:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "お名前、メールアドレス、住所、注文商品は必須です。"}), 400

    # 注文商品の税込み小計金額を合計計算するための変数を 0 で初期化します
    subtotal = 0
    # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for item in cart_items）
    for item in cart_items:
        # 右辺の結果（int(item.get('quantity', 1))）を変数 qty に代入して以降の処理で使います
        qty = int(item.get('quantity', 1))
        # 右辺の結果（int(item.get('price', item.get('unit_price', ）を変数 price に代入して以降の処理で使います
        price = int(item.get('price', item.get('unit_price', 0)))
        # 注文商品の税込み小計金額を合計計算するための変数を 0 で初期化します
        subtotal += (price * qty)

    # 商品小計が 5,000 円以上なら送料無料（0円）、未満なら送料 550 円に設定します
    shipping_fee = 0 if subtotal >= 5000 else 550
    # クーポンコードとクーポンの割引額を初期化します
    coupon_code = (req.get('coupon_code') or '').strip()
    # 変数・項目 coupon_discount に最新の値を代入・更新します
    coupon_discount = 0
    # 変数・項目 coupon_id に最新の値を代入・更新します
    coupon_id = None
    # 変数・項目 applied_coupon_label に最新の値を代入・更新します
    applied_coupon_label = None

    # 今日の日付を 'YYYYMMDD' 形式の 8 桁文字列（例: 20261112）で作ります
    today_str = datetime.now().strftime('%Y%m%d')
    # 英大文字と数字からランダムに 4 文字を選んで注文番号末尾の識別コードを作ります
    random_code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
    # 重複しない一意の注文番号（'ORD-日付-ランダム4文字'、事前指定があればそれ）を決めます
    order_no = provided_order_no if provided_order_no else f"ORD-{today_str}-{random_code}"

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 不正なユーザーIDや退会済み会員への操作を防ぐため、users テーブルに会員が実在するか確認します
            cursor.execute("SELECT `id` FROM `users` WHERE `id` = %s;", (user_id,))
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not cursor.fetchone():
                # 指定した会員や商品が見つからない旨を HTTP 404 (Not Found) で返します
                return jsonify({"status": "error", "message": "該当会員が見つかりません。"}), 404

            # 条件式（if provided_order_no）が成り立つかチェックして処理を分岐します
            if provided_order_no:
                # orders テーブルから該当ユーザー・注文番号の注文レコードを検索します
                cursor.execute("SELECT `id`, `order_no`, `user_id` FROM `orders` WHERE `order_no` = %s;", (provided_order_no,))
                # SQL 検索結果の先頭 1 行を辞書として変数 existing_ord に受け取ります（0件時は None）
                existing_ord = cursor.fetchone()
                # すでに同じデータのレコードがデータベースに存在しているか分岐チェックします
                if existing_ord:
                    # すでに同じデータのレコードがデータベースに存在しているか分岐チェックします
                    if str(existing_ord.get('user_id')) == str(user_id):
                        # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
                        return jsonify({
                            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
                            "status": "success",
                            # ユーザー画面またはログに表示する処理結果・エラー案内メッセージ
                            "message": "すでにMySQLへ登録済みの注文です。",
                            # レスポンス／設定辞書の 'already_exists' 項目をセットします
                            "already_exists": True,
                            # 注文完了直後に画面や注文履歴へ反映する注文サマリーオブジェクト
                            "order": {"order_id": existing_ord['id'], "order_no": existing_ord['order_no']}
                        # 直前で組み立てた JSON 辞書と HTTP ステータスコード 200 をセットでクライアントへ返却します
                        }), 200
                    # 重複しない一意の注文番号（'ORD-日付-ランダム4文字'、事前指定があればそれ）を決めます
                    order_no = f"ORD-{today_str}-{''.join(random.choices(string.ascii_uppercase + string.digits, k=4))}"

            # クーポンが指定されている場合、未使用の所持クーポンか検証して割引を計算します
            if coupon_code and user_id:
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute(
                        "SELECT `id`, `name`, `discount_rate`, `discount_label` FROM `user_coupons` WHERE `user_id` = %s AND `code` = %s AND `is_used` = 0;",
                        (user_id, coupon_code)
                    )
                    # SQL検索結果の先頭1行レコード（無ければNone）を取得します
                    c_row = cursor.fetchone()
                    # 条件（c_row）が成り立つか判定し、該当する場合の処理を実行します
                    if c_row:
                        # 変数・項目 coupon_id に最新の値を代入・更新します
                        coupon_id = c_row['id']
                        # 変数・項目 applied_coupon_label に最新の値を代入・更新します
                        applied_coupon_label = c_row['name']
                        # 変数・項目 d_rate に最新の値を代入・更新します
                        d_rate = float(c_row.get('discount_rate') or 0.10)
                        # 変数・項目 coupon_discount に最新の値を代入・更新します
                        coupon_discount = int(subtotal * d_rate)
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception as e_c:
                    # 実行状況や診断ログをサーバーコンソールへ出力します
                    print(f"[!] 注文時クーポン検証スキップ: {e_c}")

            # クーポン割引適用後の商品小計（0円未満にはならない）
            discounted_subtotal = max(0, subtotal - coupon_discount)

            # ポイントは配送料には影響せず、確実に配送料は払う必要がある
            # （ポイントは商品小計 discounted_subtotal までしか充当できません）
            raw_used_points = max(0, int(req.get('used_points', 0) or 0))
            # 変数・項目 used_points に最新の値を代入・更新します
            used_points = min(raw_used_points, discounted_subtotal)

            # 最終支払金額: (割引後商品小計 - 利用ポイント) + 配送料（確実に配送料を支払う）
            total_amount = (discounted_subtotal - used_points) + shipping_fee
            # 獲得予定ポイント（支払総額の1%）
            earned_points = int(req.get('earned_points', int(total_amount * 0.01)))

            # クーポンを使用済みに更新（使用したら消滅）
            if coupon_id:
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("UPDATE `user_coupons` SET `is_used` = 1, `used_at` = NOW() WHERE `id` = %s;", (coupon_id,))
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception as e_c:
                    # 実行状況や診断ログをサーバーコンソールへ出力します
                    print(f"[!] クーポン消滅更新エラー: {e_c}")

            # orders テーブルへ 1 件分の注文ヘッダ（注文番号・配送先・合計金額・使用/獲得ポイント・クーポン・注文日時）を追加します
            insert_order_sql = """
            INSERT INTO `orders` (
                `order_no`, `user_id`, `customer_name`, `customer_email`,
                `postal_code`, `address`, `phone`, `payment_method`,
                `delivery_time`, `subtotal`, `shipping_fee`, `total_amount`,
                `used_points`, `earned_points`, `coupon_code`, `coupon_discount`, `status`, `created_at`
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW());
            """
            # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
            cursor.execute(insert_order_sql, (
                # 配列要素または直前の SQL プレースホルダへ渡す値（order_no, user_id, customer_name, customer_em）です
                order_no, user_id, customer_name, customer_email,
                # 配列要素または直前の SQL プレースホルダへ渡す値（postal_code, address, phone, payment_method）です
                postal_code, address, phone, payment_method,
                # 配列要素または直前の SQL プレースホルダへ渡す値（delivery_time, subtotal, shipping_fee, total_）です
                delivery_time, subtotal, shipping_fee, total_amount,
                # SQL プレースホルダ(%s)や関数引数へ順番どおりに渡すデータ値です
                used_points, earned_points,
                # クーポンコード（使用時のみ）、クーポン割引額、注文初期ステータスです
                coupon_code if coupon_id else None, coupon_discount, "注文受付済み"
            ))
            # 今 INSERT した orders テーブルの自動採番 ID（PRIMARY KEY）を取得します
            order_id = cursor.lastrowid

            # order_items テーブルへ各注文商品の明細（商品名・サイズ・数量・単価・画像URL）を追加します
            insert_item_sql = """
            # 注文に含まれる商品の詳細情報を1行ずつ注文明細テーブルへ保存するSQLです
            INSERT INTO `order_items` (
                # 注文ID、商品ID、商品名カラムです
                `order_id`, `product_id`, `product_name`,
                # サイズ、数量、購入時単価、商品画像URLカラムです
                `size`, `quantity`, `unit_price`, `image_url`
            # プレースホルダ経由で安全に値を流し込みます
            ) VALUES (%s, %s, %s, %s, %s, %s, %s);
            """
            # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for item in cart_items）
            for item in cart_items:
                # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
                cursor.execute(insert_item_sql, (
                    # 配列要素または直前の SQL プレースホルダへ渡す値（order_id）です
                    order_id,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（item.get('id', item.get('product_id', 0))）です
                    item.get('id', item.get('product_id', 0)),
                    # 配列要素または直前の SQL プレースホルダへ渡す値（item.get('name', item.get('product_name', '商品）です
                    item.get('name', item.get('product_name', '商品名未定')),
                    # 配列要素または直前の SQL プレースホルダへ渡す値（item.get('size', 'M')）です
                    item.get('size', 'M'),
                    # 配列要素または直前の SQL プレースホルダへ渡す値（int(item.get('quantity', 1))）です
                    int(item.get('quantity', 1)),
                    # 配列要素または直前の SQL プレースホルダへ渡す値（int(item.get('price', item.get('unit_price', ）です
                    int(item.get('price', item.get('unit_price', 0))),
                    # SQL プレースホルダ(%s)や関数引数へ順番どおりに渡すデータ値（item.get('image', item.get('image_url', 'ass）です
                    item.get('image', item.get('image_url', 'assets/images/item_tshirt.jpg'))
                ))

            # closet_items テーブルへ購入商品や手持ち服を登録します（同一キー重複時は項目を上書き更新）
            insert_closet_sql = """
            INSERT INTO `closet_items` (
                `user_id`, `item_uid`, `product_id`, `name`, `category`, `color`,
                `season`, `image_url`, `is_owned`, `is_purchased`, `price`, `purchase_date`, `created_at`
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 1, 1, %s, %s, NOW())
            ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
            """
            # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for idx, item in enumerate(cart_items)）
            for idx, item in enumerate(cart_items):
                # 右辺の結果（item.get('id', item.get('product_id', 0))）を変数 p_id に代入して以降の処理で使います
                p_id = item.get('id', item.get('product_id', 0))
                # 右辺の結果（f"purchased-{p_id}-{order_no}-{idx}"）を変数 item_uid に代入して以降の処理で使います
                item_uid = f"purchased-{p_id}-{order_no}-{idx}"
                # 右辺の結果（item.get('category', 'TOPS')）を変数 category に代入して以降の処理で使います
                category = item.get('category', 'TOPS')
                # 右辺の結果（item.get('color', 'BLACK')）を変数 color に代入して以降の処理で使います
                color = item.get('color', 'BLACK')
                # 右辺の結果（int(item.get('price', item.get('unit_price', ）を変数 price に代入して以降の処理で使います
                price = int(item.get('price', item.get('unit_price', 0)))
                # 右辺の結果（item.get('image', item.get('image_url', ''))）を変数 image_url に代入して以降の処理で使います
                image_url = item.get('image', item.get('image_url', ''))
                # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
                cursor.execute(insert_closet_sql, (
                    # 配列要素または直前の SQL プレースホルダへ渡す値（user_id）です
                    user_id,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（item_uid）です
                    item_uid,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（p_id）です
                    p_id,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（item.get('name', item.get('product_name', '購入）です
                    item.get('name', item.get('product_name', '購入商品')),
                    # 配列要素または直前の SQL プレースホルダへ渡す値（category）です
                    category,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（color）です
                    color,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（item.get('season', '通年')）です
                    item.get('season', '通年'),
                    # 配列要素または直前の SQL プレースホルダへ渡す値（image_url）です
                    image_url,
                    # 配列要素または直前の SQL プレースホルダへ渡す値（price）です
                    price,
                    # SQL プレースホルダ(%s)や関数引数へ順番どおりに渡すデータ値（today_str）です
                    today_str
                ))
                # 購入した商品がお気に入りに登録されていた場合、クローゼット登録（購入済み）に伴いお気に入りから自動解除します
                try:
                    # お気に入りテーブル（favorites）から該当会員・該当商品のレコードを削除します
                    cursor.execute("DELETE FROM `favorites` WHERE `user_id` = %s AND `product_id` = %s;", (user_id, p_id))
                # 未登録時やエラー時でも注文完了処理を止めないよう安全に例外を受け止めます
                except Exception as e_fav:
                    # エラー時は何もしないでスキップします
                    pass

            # 注文後の残高ポイント数（フロントへ返す最新値）の変数を初期化します
            updated_points = None
            # 条件式（if user_id and not is_sync）が成り立つかチェックして処理を分岐します
            if user_id and not is_sync:
                # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
                cursor.execute("SELECT `points` FROM `users` WHERE `id` = %s;", (user_id,))
                # SQL 検索結果の先頭 1 行を辞書として変数 u_row に受け取ります（0件時は None）
                u_row = cursor.fetchone()
                # 条件式（if u_row is not None）が成り立つかチェックして処理を分岐します
                if u_row is not None:
                    # 初期保有ポイント（ポイントは0から）を取り出します
                    curr_pts = int(u_row.get('points', 0) if u_row.get('points') is not None else 0)
                    # 注文後の残高ポイント数（フロントへ返す最新値）の変数を初期化します
                    updated_points = max(0, curr_pts - used_points) + earned_points
                    # 計算した最新の保有ポイント残高を users テーブルに上書き更新します
                    cursor.execute("UPDATE `users` SET `points` = %s WHERE `id` = %s;", (updated_points, user_id))
                # カート内容を入れ替え・または注文確定により空にするため対象ユーザーの cart_items を全削除します
                cursor.execute("DELETE FROM `cart_items` WHERE `user_id` = %s;", (user_id,))

        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()

        # フロントエンドへ返却する新規注文完了サマリー辞書を組み立てます
        created_order_data = {
            # データベースが自動採番した注文テーブルの内部連番 ID
            "order_id": order_id,
            # ORD-日付-英数字 形式の画面表示用注文番号
            "order_no": order_no,
            # 注文日時（YYYY/MM/DD HH:MM 形式文字列）
            "date": datetime.now().strftime('%Y/%m/%d %H:%M'),
            # レスポンス／設定辞書の 'customer_name' 項目をセットします
            "customer_name": customer_name,
            # レスポンス／設定辞書の 'customer_email' 項目をセットします
            "customer_email": customer_email,
            # レスポンス／設定辞書の 'address' 項目をセットします
            "address": address,
            # レスポンス／設定辞書の 'payment_method' 項目をセットします
            "payment_method": payment_method,
            # レスポンス／設定辞書の 'delivery_time' 項目をセットします
            "delivery_time": delivery_time,
            # 注文商品の小計金額（円）
            "subtotal": subtotal,
            # 配送送料（5,000円以上なら 0 円、未満なら 550 円）
            "shipping_fee": shipping_fee,
            # 適用されたクーポンコードおよび割引額
            "coupon_code": coupon_code if coupon_id else None,
            # レスポンス／設定辞書のキー「coupon_discount」の値を設定します
            "coupon_discount": coupon_discount,
            # 今回の注文支払いに充当したポイント数（商品小計のみ対象・送料には影響なし）
            "used_points": used_points,
            # 今回の注文で新たに獲得したポイント数
            "earned_points": earned_points,
            # 送料加算・クーポン・ポイント割引後の最終請求金額（円・確実に送料は含まれる）
            "total_amount": total_amount,
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "注文受付・発送準備中",
            # 含まれる商品アイテムリスト配列
            "items": cart_items
        }

        # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
        return jsonify({
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "success",
            # ユーザー画面またはログに表示する処理結果・エラー案内メッセージ
            "message": "ご注文が正常に完了しました！",
            # 注文完了直後に画面や注文履歴へ反映する注文サマリーオブジェクト
            "order": created_order_data,
            # 清算反映後の最新保有ポイント残高
            "updated_points": updated_points
        # 直前で組み立てた JSON 辞書と HTTP ステータスコード 201 をセットでクライアントへ返却します
        }), 201

    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] 注文保存エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": f"注文処理に失敗しました: {str(e)}"}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/orders」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/orders', methods=['GET'])
# ログイン中の user_id に紐づく注文履歴と各注文明細を MySQL から取得して返す GET API 関数です
# ==========================================================================
# 【関数】get_orders()
# 【役割】指定会員の過去の購入履歴と注文明細を新しい順で返す取得API
# 【具体的な処理内容】
#   ・orders と order_items を結合整形し、獲得ポイント補完と残高同期も実施します
# ==========================================================================
def get_orders():
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(request.args.get('user_id', None))
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "orders": []}), 200

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 注文者ユーザーの名前を users テーブルから取得します
            cursor.execute("SELECT `name` FROM `users` WHERE `id` = %s;", (user_id,))
            # 検索結果からユーザー情報の行を取り出します
            u_row = cursor.fetchone()
            # 取得できたユーザー名、もしくは初期値「会員様」を設定します
            current_user_name = u_row['name'] if u_row and u_row.get('name') else '会員様'

            # orders テーブルから該当ユーザー・注文番号の注文レコードを検索します
            cursor.execute("SELECT * FROM `orders` WHERE `user_id` = %s ORDER BY `created_at` DESC;", (user_id,))
            # ユーザーIDに一致する注文レコード一覧を新しい順で取得します
            orders = cursor.fetchall()

            # 獲得累計ポイントの集計用変数を0で初期化します
            total_earned_pts = 0
            # 利用累計ポイントの集計用変数を0で初期化します
            total_used_pts = 0
            # 取得した注文レコードを1件ずつ順番にループ処理します
            for o in orders:
                # 注文者の名前を確実にセット（誰が購入したか保存・表示用）
                if not o.get('customer_name'):
                    # 注文データにお名前を格納します
                    o['customer_name'] = current_user_name
                # 過去注文で earned_points が 0 の場合はお支払い金額の 1% を補完して DB も更新します
                t_amt = int(o.get('total_amount') or o.get('subtotal') or 0)
                # 注文データから獲得ポイントを数値として取得します
                e_pts = int(o.get('earned_points') or 0)
                # もし獲得ポイントが未設定（0以下）でお支払い金額がある場合は自動計算します
                if e_pts <= 0 and t_amt > 0:
                    # お支払い合計額の1%（最低1ポイント）を獲得ポイントとして算出します
                    e_pts = max(1, int(t_amt * 0.01))
                    # 注文オブジェクトの獲得ポイントを更新します
                    o['earned_points'] = e_pts
                    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                    try:
                        # データベース側の orders テーブルの earned_points も更新保存します
                        cursor.execute("UPDATE `orders` SET `earned_points` = %s WHERE `id` = %s;", (e_pts, o['id']))
                    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                    except Exception:
                        # 例外・条件時の処理なし（安全にスルー）を指定します
                        pass
                # 利用ポイントを数値として安全に取得します
                u_pts = max(0, int(o.get('used_points') or 0))
                # 累計獲得ポイントにこの注文のポイントを加算します
                total_earned_pts += e_pts
                # 累計利用ポイントにこの注文で使ったポイントを加算します
                total_used_pts += u_pts

                # 条件式（if isinstance(o['created_at'], datetime)）が成り立つかチェックして処理を分岐します
                if isinstance(o['created_at'], datetime):
                    # 辞書・配列要素 o['date'] に最新の値をセットします
                    o['date'] = o['created_at'].strftime('%Y/%m/%d %H:%M')
                # 上記の if / elif 条件に当てはまらなかった場合の分岐処理です
                else:
                    # 辞書・配列要素 o['date'] に最新の値をセットします
                    o['date'] = str(o['created_at'])

                # order_items テーブルから該当注文に含まれる商品明細行を取得します
                cursor.execute("SELECT * FROM `order_items` WHERE `order_id` = %s;", (o['id'],))
                # SQL 検索で見つかった全行データを辞書のリストとして変数 items に受け取ります
                items = cursor.fetchall()
                # 辞書・配列要素 o['items_detail'] に最新の値をセットします
                o['items_detail'] = items
                # 辞書・配列要素 o['items'] に最新の値をセットします
                o['items'] = [
                    # リストや返却データへ格納する新しい辞書（キーと値のペア）の記述を開始します
                    {
                        # レコード・商品・アイテムを識別する ID
                        "id": it['product_id'],
                        # 表示名称
                        "name": it['product_name'],
                        # 選択サイズ名（XS / S / M / L / XL 等）
                        "size": it['size'],
                        # 数量（個数）
                        "quantity": it['quantity'],
                        # 販売価格（円・整数）
                        "price": it['unit_price'],
                        # 商品・服画像の URL / パス文字列
                        "image": it['image_url']
                    }
                    # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for it in item）
                    for it in items
                ]
                # 右辺の結果（[f"{it['product_name']} ({it['size']}) × {it['quantity']}" for it in items]）を変数 item_summary_list に代入して以降の処理で使います
                item_summary_list = [f"{it['product_name']} ({it['size']}) × {it['quantity']}" for it in items]
                # 辞書・配列要素 o['items_summary'] に最新の値をセットします
                o['items_summary'] = ", ".join(item_summary_list) if item_summary_list else "注文商品"

            # 購入で加算されたポイント合計（−利用ポイント）を users.points にも同期します
            net_user_points = max(0, total_earned_pts - total_used_pts)
            # 注文が1件以上存在する場合に会員テーブルへ最新ポイントを書き込みます
            if orders:
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # users テーブルの points 列を計算後の最新ポイントに更新します
                    cursor.execute("UPDATE `users` SET `points` = %s WHERE `id` = %s;", (net_user_points, user_id))
                    # データベースへの変更を確定（コミット）します
                    conn.commit()
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass

        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "orders": orders, "user_points": net_user_points}), 200

    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] 注文履歴取得エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# ==============================================================================
#  5. 会員認証 & HttpOnly Cookie セッション管理 API (/api/auth/*)
# ==============================================================================
# 推測不可能な 32 バイト乱数セッショントークンを発行し、MySQL user_sessions テーブルへ 7 日間期限で登録します
# ==========================================================================
# 【関数】create_user_session(conn, user_id)
# 【役割】推測困難なログインセッショントークンを発行してMySQLへ保存する認証係
# 【具体的な処理内容】
#   ・secrets.token_urlsafe(32) でトークンを作り、7日間有効期限で user_sessions へ登録します
# ==========================================================================
def create_user_session(conn, user_id):
    # Cookie から取り出したセッション識別トークン（未ログイン時は None）です
    token = secrets.token_urlsafe(32)
    # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
    with conn.cursor() as cursor:
        # このユーザーの古いセッションレコードをピンポイントに削除します（全行ロック競合を防止）
        cursor.execute("DELETE FROM `user_sessions` WHERE `user_id` = %s;", (user_id,))
        # 新しく発行したランダムセッショントークンと 7 日後の有効期限を user_sessions テーブルへ登録します
        cursor.execute(
            # 上のカーソルで実行する INSERT 新規登録 SQL 文です（%s に下の値が埋め込まれます）
            "INSERT INTO `user_sessions` (`session_token`, `user_id`, `expires_at`) VALUES (%s, %s, DATE_ADD(NOW(), INTERVAL %s DAY));",
            # 配列要素または直前の SQL プレースホルダへ渡す値（(token, user_id, SESSION_TTL_DAYS)）です
            (token, user_id, SESSION_TTL_DAYS)
        )
    # 結果（token）を呼び出し元へ返却します
    return token

# HTTPS クラウド環境やクロスオリジン構成に応じた安全な Cookie 属性（Secure / SameSite）を判定します
# ==========================================================================
# 【関数】_get_cookie_security_flags()
# 【役割】HTTPSやクロスオリジン構成に応じた安全なCookie属性（Secure/SameSite）を判定する係
# 【具体的な処理内容】
#   ・X-Forwarded-Proto や環境変数から本番HTTPS向けセキュリティ設定を自動決定します
# ==========================================================================
def _get_cookie_security_flags():
    # 変数・項目 is_https に最新の値を代入・更新します
    is_https = bool(request.is_secure or request.headers.get('X-Forwarded-Proto', '').split(',')[0].strip().lower() == 'https')
    # 変数・項目 secure_env に最新の値を代入・更新します
    secure_env = (os.environ.get('COOKIE_SECURE') or 'auto').strip().lower()
    # 条件（secure_env in ('1', 'true', 'yes', 'on')）が成り立つか判定し、該当する場合の処理を実行します
    if secure_env in ('1', 'true', 'yes', 'on'):
        # 変数・項目 secure に最新の値を代入・更新します
        secure = True
    # 前の条件に当てはまらず、別条件（secure_env in ('0', 'false', 'no', 'off')）を満たす場合の分岐処理です
    elif secure_env in ('0', 'false', 'no', 'off'):
        # 変数・項目 secure に最新の値を代入・更新します
        secure = False
    # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
    else:
        # 変数・項目 secure に最新の値を代入・更新します
        secure = is_https

    # 変数・項目 samesite_env に最新の値を代入・更新します
    samesite_env = (os.environ.get('COOKIE_SAMESITE') or 'Lax').strip()
    # 変数・項目 samesite に最新の値を代入・更新します
    samesite = samesite_env if samesite_env in ('Lax', 'Strict', 'None') else 'Lax'
    # 条件（samesite == 'None'）が成り立つか判定し、該当する場合の処理を実行します
    if samesite == 'None':
        # ブラウザ仕様上 SameSite=None には Secure=True が必須
        secure = True
    # 処理結果（secure, samesite）を呼び出し元へ返却します
    return secure, samesite

# ブラウザの JS から盗み読みできない安全な HttpOnly フラグ付き Cookie にトークンを書き込む関数です
# ==========================================================================
# 【関数】attach_session_cookie(response, token)
# 【役割】JavaScriptから読めないHttpOnlyセッションCookieをレスポンスへ付与する係
# 【具体的な処理内容】
#   ・XSS対策の httponly=True と環境に応じた secure / samesite を設定します
# ==========================================================================
def attach_session_cookie(response, token):
    # 後続処理に必要なデータ整形・API補助処理を実行します
    secure, samesite = _get_cookie_security_flags()
    # 後続処理に必要なデータ整形・API補助処理を実行します
    response.set_cookie(
        # 後続処理に必要なデータ整形・API補助処理を実行します
        SESSION_COOKIE_NAME,
        # 後続処理に必要なデータ整形・API補助処理を実行します
        token,
        # 変数・項目 max_age に最新の値を代入・更新します
        max_age=SESSION_TTL_DAYS * 24 * 60 * 60,
        # 変数・項目 httponly に最新の値を代入・更新します
        httponly=True,
        # 変数・項目 secure に最新の値を代入・更新します
        secure=secure,
        # 変数・項目 samesite に最新の値を代入・更新します
        samesite=samesite,
        # 変数・項目 path に最新の値を代入・更新します
        path='/'
    )
    # 処理結果（response）を呼び出し元へ返却します
    return response

# ログアウトや期限切れ時にブラウザのセッション Cookie を削除指示する関数です
# ==========================================================================
# 【関数】clear_session_cookie(response)
# 【役割】ログアウトやセッション失効時にブラウザ側Cookieを即時削除指示する係
# 【具体的な処理内容】
#   ・同一パス・同一セキュリティ属性で manekin_session Cookie を失効させます
# ==========================================================================
def clear_session_cookie(response):
    # 後続処理に必要なデータ整形・API補助処理を実行します
    secure, samesite = _get_cookie_security_flags()
    # 後続処理に必要なデータ整形・API補助処理を実行します
    response.delete_cookie(SESSION_COOKIE_NAME, path='/', secure=secure, samesite=samesite)
    # 処理結果（response）を呼び出し元へ返却します
    return response

# URL パス「/api/auth/register」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/auth/register', methods=['POST'])
# 新規会員登録（重複メールチェック、会員レコード作成、初回1000ポイント付与、セッションCookie発行）を行う API です
# ==========================================================================
# 【関数】register_user()
# 【役割】新規会員登録（重複メール確認・初回クーポン付与・自動ログイン）を行うAPI
# 【具体的な処理内容】
#   ・users テーブルへ新規登録し、WELCOME10進呈とHttpOnlyセッションCookie発行を行います
# ==========================================================================
def register_user():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 右辺の結果（req.get('name', '').strip()）を変数 name に代入して以降の処理で使います
    name = req.get('name', '').strip()
    # 右辺の結果（req.get('email', '').strip()）を変数 email に代入して以降の処理で使います
    email = req.get('email', '').strip()
    # 右辺の結果（req.get('password', '').strip()）を変数 password に代入して以降の処理で使います
    password = req.get('password', '').strip()

    # 条件式（if not name or not email or not password）が成り立つかチェックして処理を分岐します
    if not name or not email or not password:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "すべての項目を入力してください。"}), 400

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 入力されたメールアドレスが既に users テーブルに登録済みか重複チェックします
            cursor.execute("SELECT `id` FROM `users` WHERE `email` = %s;", (email,))
            # 条件式（if cursor.fetchone()）が成り立つかチェックして処理を分岐します
            if cursor.fetchone():
                # メールアドレス重複などを示す HTTP 409 (Conflict) エラーを JSON で返します
                return jsonify({"status": "error", "message": "このメールアドレスは既に登録されています。"}), 409

            # 新しい会員レコード（ポイントは0から！）を MySQL users テーブルへ登録します
            cursor.execute(
                # 上のカーソルで実行する INSERT 新規登録 SQL 文です（%s に下の値が埋め込まれます）
                "INSERT INTO `users` (`name`, `email`, `password_hash`, `points`, `created_at`) VALUES (%s, %s, %s, 0, NOW());",
                # 直前の SQL クエリの %s に安全に埋め込むパラメータタプル (name, email, password) です
                (name, email, password)
            )
            # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
            user_id = cursor.lastrowid

            # 初期配布クーポン（初回限定 1割引クーポン）を付与（使用したら消滅）
            # 【関数呼出】grant_welcome_coupon()：新規会員へ初回限定1割引クーポン（WELCOME10）を重複なしで付与する
            grant_welcome_coupon(cursor, user_id)
        # MySQL user_sessions テーブルに保存し Cookie へセットする乱数トークンを発行します
        # 【関数呼出】create_user_session()：推測不可能なセッショントークンを発行しMySQLへ7日間期限で保存する
        session_token = create_user_session(conn, user_id)
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()

        # JSON レスポンスに Set-Cookie ヘッダを後から載せられる Response オブジェクトを作ります
        resp = make_response(jsonify({
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "success",
            # ユーザー画面またはログに表示する処理結果・エラー案内メッセージ
            "message": "会員登録が完了しました。【初回限定】1割引クーポンを進呈しました！",
            # フロントエンド AppState.currentUser に格納する会員情報オブジェクト
            "user": {
                # レコード・商品・アイテムを識別する ID
                "id": user_id,
                # 表示名称
                "name": name,
                # メールアドレス
                "email": email,
                # 現在保有している利用可能ポイント残高（0からスタート）
                "points": 0
            }
        # ここまで組み立てた辞書を JSON 化し、HTTP ステータス 201 番を添えて返却します
        }), 201)
        # 応答オブジェクトに安全な HttpOnly セッションCookieを付与してからクライアントへ返却します
        # 【関数呼出】attach_session_cookie()：レスポンスに安全なHttpOnlyログインセッションCookieを付与する
        return attach_session_cookie(resp, session_token)

    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/auth/login」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/auth/login', methods=['POST'])
# メールアドレスとパスワードを MySQL で照合し、一致したら新しいセッションCookieを発行して会員情報を返します
# ==========================================================================
# 【関数】login_user()
# 【役割】メールアドレスとパスワードをMySQL照合してログインセッションを発行するAPI
# 【具体的な処理内容】
#   ・一致した会員情報を取得し、新しいセッショントークンをCookieへ付与して返します
# ==========================================================================
def login_user():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 右辺の結果（req.get('email', '').strip()）を変数 email に代入して以降の処理で使います
    email = req.get('email', '').strip()
    # 右辺の結果（req.get('password', '').strip()）を変数 password に代入して以降の処理で使います
    password = req.get('password', '').strip()

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 入力されたメールアドレスとパスワードに一致する会員を users テーブルから検索します
            cursor.execute("SELECT `id`, `name`, `email`, `points` FROM `users` WHERE `email` = %s AND `password_hash` = %s;", (email, password))
            # SQL で検索した会員 1 名分のユーザー情報辞書（または未存在時 None）を取得します
            user = cursor.fetchone()
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not user:
                # 認証失敗（ログイン情報不一致）を示すエラー応答（HTTP 401 Unauthorized）を返します
                return jsonify({"status": "error", "message": "メールアドレスまたはパスワードが正しくありません。"}), 401

            # 条件式（if user.get('points') is None）が成り立つかチェックして処理を分岐します
            if user.get('points') is None:
                # 初期ポイントは 0 からスタートします
                user['points'] = 0

        # MySQL user_sessions テーブルに保存し Cookie へセットする乱数トークンを発行します
        # 【関数呼出】create_user_session()：推測不可能なセッショントークンを発行しMySQLへ7日間期限で保存する
        session_token = create_user_session(conn, user['id'])
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()

        # JSON レスポンスに Set-Cookie ヘッダを後から載せられる Response オブジェクトを作ります
        resp = make_response(jsonify({
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "success",
            # ユーザー画面またはログに表示する処理結果・エラー案内メッセージ
            "message": "ログインしました。",
            # フロントエンド AppState.currentUser に格納する会員情報オブジェクト
            "user": user
        # ここまで組み立てた辞書を JSON 化し、HTTP ステータス 200 番を添えて返却します
        }), 200)
        # 応答オブジェクトに安全な HttpOnly セッションCookieを付与してからクライアントへ返却します
        # 【関数呼出】attach_session_cookie()：レスポンスに安全なHttpOnlyログインセッションCookieを付与する
        return attach_session_cookie(resp, session_token)

    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/auth/me」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/auth/me', methods=['GET'])
# リクエストCookieのトークンを MySQL user_sessions と突合し、リロード後も現在ログイン中の会員を返します
# ==========================================================================
# 【関数】get_current_auth_user()
# 【役割】ブラウザから送られたHttpOnlyセッションCookieを検証してログイン中会員を返すAPI
# 【具体的な処理内容】
#   ・有効期限内の user_sessions を照合し、最新の会員情報とポイント残高を返却します
# ==========================================================================
def get_current_auth_user():
    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # Cookie から取り出したセッション識別トークン（未ログイン時は None）です
    token = request.cookies.get(SESSION_COOKIE_NAME)
    # 条件式（if not token）が成り立つかチェックして処理を分岐します
    if not token:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "authenticated": False, "user": None}), 200

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # user_sessions と users を結合(JOIN)し、有効期限切れ前のセッションに紐づく会員を取得します
            cursor.execute(
                """
                SELECT u.`id`, u.`name`, u.`email`, u.`points`
                FROM `user_sessions` s
                INNER JOIN `users` u ON u.`id` = s.`user_id`
                WHERE s.`session_token` = %s AND s.`expires_at` > NOW()
                LIMIT 1;
                """,
                # 配列要素または直前の SQL プレースホルダへ渡す値（(token,)）です
                (token,)
            )
            # SQL で検索した会員 1 名分のユーザー情報辞書（または未存在時 None）を取得します
            user = cursor.fetchone()
            # 条件式（if user）が成り立つかチェックして処理を分岐します
            if user:
                # 条件式（if user.get('points') is None）が成り立つかチェックして処理を分岐します
                if user.get('points') is None:
                    # 初期保有ポイントは 0 からです
                    user['points'] = 0
                # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
                return jsonify({"status": "success", "authenticated": True, "user": user}), 200

            # 有効期限切れ、またはログアウト済みのセッションレコードを user_sessions テーブルから削除します
            cursor.execute("DELETE FROM `user_sessions` WHERE `session_token` = %s;", (token,))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # JSON レスポンスに Set-Cookie ヘッダを後から載せられる Response オブジェクトを作ります
        resp = make_response(jsonify({"status": "success", "authenticated": False, "user": None}), 200)
        # ブラウザ側の古いセッションCookieを消去する指示を付けてレスポンスを返します
        # 【関数呼出】clear_session_cookie()：ブラウザのログインセッションCookieを削除する指示をレスポンスへ付ける
        return clear_session_cookie(resp)
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] セッション復元エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/auth/logout」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/auth/logout', methods=['POST'])
# 現在のセッショントークンを MySQL から削除し、ブラウザのセッションCookieも無効化するログアウト API です
# ==========================================================================
# 【関数】logout_user()
# 【役割】現在のログインセッションをMySQLとブラウザCookieの両方から破棄するAPI
# 【具体的な処理内容】
#   ・user_sessions の該当レコードを削除し、Cookie消去ヘッダを返します
# ==========================================================================
def logout_user():
    # Cookie から取り出したセッション識別トークン（未ログイン時は None）です
    token = request.cookies.get(SESSION_COOKIE_NAME)
    # 条件式（if token）が成り立つかチェックして処理を分岐します
    if token:
        # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
        # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
        conn = get_db_connection()
        # 条件式（if conn）が成り立つかチェックして処理を分岐します
        if conn:
            # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
            try:
                # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
                with conn.cursor() as cursor:
                    # 有効期限切れ、またはログアウト済みのセッションレコードを user_sessions テーブルから削除します
                    cursor.execute("DELETE FROM `user_sessions` WHERE `session_token` = %s;", (token,))
                # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
                conn.commit()
            # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
            except Exception as e:
                # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
                conn.rollback()
                # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
                print(f"[!] ログアウトセッション削除エラー: {e}")
            # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
            finally:
                # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
                conn.close()

    # JSON レスポンスに Set-Cookie ヘッダを後から載せられる Response オブジェクトを作ります
    resp = make_response(jsonify({"status": "success", "message": "ログアウトしました。"}), 200)
    # ブラウザ側の古いセッションCookieを消去する指示を付けてレスポンスを返します
    # 【関数呼出】clear_session_cookie()：ブラウザのログインセッションCookieを削除する指示をレスポンスへ付ける
    return clear_session_cookie(resp)

# URL パス「/api/coupons」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/coupons', methods=['GET'])
# ログイン中のユーザーの保有クーポン一覧（未使用・使用済み）を取得して返す API です
# ==========================================================================
# 【関数】get_user_coupons()
# 【役割】ログイン中会員が現在利用できる未使用クーポン一覧を返す取得API
# 【具体的な処理内容】
#   ・全会員配布クーポンの未受取分を自動付与したうえで、is_used=0 のみ返却します
# ==========================================================================
def get_user_coupons():
    # URLクエリパラメータから user_id を取得し、数値型に変換・検証します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(request.args.get('user_id', None))
    # 会員IDが指定されていない（未ログインなど）の場合は空のクーポン一覧を返します
    if not user_id:
        # クーポン0件の成功レスポンスを返します
        return jsonify({"status": "success", "coupons": []}), 200

    # データベースへの接続を取得します
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # データベースに接続できなかった場合はエラーを返します
    if not conn:
        # 接続失敗エラー（HTTP 500）を返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベース操作の例外エラーを監視する try ブロックです
    try:
        # 管理者サイトで「全会員配布」された未受取クーポンがあれば、このユーザーへ自動付与します（新規登録会員にも自動配布）
        sync_global_admin_coupons_for_user(conn, user_id)
        # SQL操作用カーソルを開きます
        with conn.cursor() as cursor:
            # ユーザーの所持クーポン一覧から「未使用（is_used = 0）」のみ取得します（使用済みは表示しない）
            cursor.execute("SELECT * FROM `user_coupons` WHERE `user_id` = %s AND `is_used` = 0 ORDER BY `created_at` DESC;", (user_id,))
            # 取得結果の全レコードをリストで受け取ります
            coupons = cursor.fetchall()
            # 各クーポンの日付型や数値をJSONで送れる形式に1件ずつ整形します
            for c in coupons:
                # 作成日時（created_at）が datetime オブジェクトなら読みやすい文字列に変換します
                if isinstance(c.get('created_at'), datetime):
                    # 年/月/日 時:分 の書式文字列に変換します
                    c['created_at'] = c['created_at'].strftime('%Y/%m/%d %H:%M')
                # 使用日時（used_at）が datetime オブジェクトなら読みやすい文字列に変換します
                if isinstance(c.get('used_at'), datetime):
                    # 年/月/日 時:分 の書式文字列に変換します
                    c['used_at'] = c['used_at'].strftime('%Y/%m/%d %H:%M')
                # 割引率（discount_rate）が存在する場合は小数の数値型（float）に変換します
                if c.get('discount_rate') is not None:
                    # 浮動小数点数（float）に変換して格納します
                    c['discount_rate'] = float(c['discount_rate'])

        # 整形済みのクーポン一覧をJSONで返します
        return jsonify({"status": "success", "coupons": coupons}), 200
    # 通信やSQLのエラーを受け止める catch ブロックです
    except Exception as e:
        # コンソールにエラー内容を出力します
        print(f"[!] クーポン取得エラー: {e}")
        # テーブルが存在しない可能性に備えてテーブル作成を試みます
        # 【関数呼出】ensure_account_tables()：会員別データ保存に必要なMySQLテーブル群と不足カラムを自動作成する
        ensure_account_tables()
        # 画面が止まらないよう空リストで安全に成功応答を返します
        return jsonify({"status": "success", "coupons": []}), 200
    # 接続の後始末を必ず実行する finally ブロックです
    finally:
        # MySQLデータベース接続を閉じます
        conn.close()

# ==============================================================================
#  6. アカウント別お気に入り管理 API (/api/favorites/*)
# ==============================================================================
# URL パス「/api/favorites」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/favorites', methods=['GET'])
# 指定 user_id がお気に入り登録している商品ID一覧と商品ごとの選択サイズを MySQL favorites から取得します
# ==========================================================================
# 【関数】get_favorites()
# 【役割】ログイン中会員のお気に入り商品ID一覧と登録サイズ辞書を返す取得API
# 【具体的な処理内容】
#   ・favorites テーブルから商品IDとS/M/Lサイズを読み出して整形返却します
# ==========================================================================
def get_favorites():
    # 条件（not _tables_ensured）が成り立つか判定し、該当する場合の処理を実行します
    if not _tables_ensured:
        # 後続処理に必要なデータ整形・API補助処理を実行します
        ensure_account_tables()
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(request.args.get('user_id', None))
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "favorites": [], "favorite_sizes": {}}), 200

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # favorites テーブルからお気に入り登録済みのレコード・商品ID・登録サイズを取得します
            cursor.execute("SELECT `product_id`, `size` FROM `favorites` WHERE `user_id` = %s;", (user_id,))
            # SQL 検索で見つかった全行データを辞書のリストとして変数 rows に受け取ります
            rows = cursor.fetchall()
            # 右辺の結果（list(set(r['product_id'] for r in rows))）を変数 fav_ids に代入して以降の処理で使います
            fav_ids = list(set(r['product_id'] for r in rows))
            # 商品IDごとの登録サイズ辞書（例: {"1": "L", "3": "M"}）を組み立てます
            fav_sizes = {}
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for r in rows:
                # 変数・項目 sz に最新の値を代入・更新します
                sz = (r.get('size') or 'M').strip().upper()
                # 条件（sz not in ('S', 'M', 'L')）が成り立つか判定し、該当する場合の処理を実行します
                if sz not in ('S', 'M', 'L'):
                    # 変数・項目 sz に最新の値を代入・更新します
                    sz = 'M'
                # 後続処理に必要なデータ整形・API補助処理を実行します
                fav_sizes[str(r['product_id'])] = sz
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "favorites": fav_ids, "favorite_sizes": fav_sizes}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/favorites/toggle」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/favorites/toggle', methods=['POST'])
# お気に入り登録の「追加（サイズ付き）／サイズ変更／解除」を保存する POST API 関数です
# ==========================================================================
# 【関数】toggle_favorite()
# 【役割】お気に入りの追加・サイズ変更・解除をMySQL favorites テーブルへ反映するAPI
# 【具体的な処理内容】
#   ・action指定または現在の登録有無に応じて追加・サイズ更新・削除を処理します
# ==========================================================================
def toggle_favorite():
    # 条件（not _tables_ensured）が成り立つか判定し、該当する場合の処理を実行します
    if not _tables_ensured:
        # 後続処理に必要なデータ整形・API補助処理を実行します
        ensure_account_tables()
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 右辺の結果（req.get('product_id')）を変数 product_id に代入して以降の処理で使います
    product_id = req.get('product_id')
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(req.get('user_id'))
    # クライアント指定のアクション（'add' / 'remove' / 'update_size' / None）と選択サイズを取得します
    req_action = (req.get('action') or '').strip().lower()
    # 変数・項目 size に最新の値を代入・更新します
    size = str(req.get('size') or 'M').strip().upper()
    # 条件（size not in ('S', 'M', 'L')）が成り立つか判定し、該当する場合の処理を実行します
    if size not in ('S', 'M', 'L'):
        # 変数・項目 size に最新の値を代入・更新します
        size = 'M'

    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not product_id or not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "商品IDと有効なユーザーIDが必要です。"}), 400

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # favorites テーブルからお気に入り登録済みのレコード・商品IDを取得します
            cursor.execute("SELECT `id` FROM `favorites` WHERE `product_id` = %s AND `user_id` = %s;", (product_id, user_id))
            # SQL 検索結果の先頭 1 行を辞書として変数 existing に受け取ります（0件時は None）
            existing = cursor.fetchone()
            # すでに同じデータのレコードがデータベースに存在しているか分岐チェックします
            if existing:
                # 条件（req_action in ('update_size', 'add')）が成り立つか判定し、該当する場合の処理を実行します
                if req_action in ('update_size', 'add'):
                    # 既に登録済みでサイズ更新または再指定の場合は、サイズ列を上書き更新します
                    cursor.execute("UPDATE `favorites` SET `size` = %s WHERE `id` = %s;", (size, existing['id']))
                    # 変数・項目 action に最新の値を代入・更新します
                    action = "updated"
                # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
                else:
                    # 既に登録済みだったので、そのお気に入りレコードを favorites テーブルから削除（解除）します
                    cursor.execute("DELETE FROM `favorites` WHERE `id` = %s;", (existing['id'],))
                    # 右辺の結果（"removed"）を変数 action に代入して以降の処理で使います
                    action = "removed"
            # 上記の if / elif 条件に当てはまらなかった場合の分岐処理です
            else:
                # 条件（req_action == 'remove'）が成り立つか判定し、該当する場合の処理を実行します
                if req_action == 'remove':
                    # 変数・項目 action に最新の値を代入・更新します
                    action = "removed"
                # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
                else:
                    # 指定の商品IDと選択サイズをユーザーのお気に入りとして favorites テーブルへ新規追加します
                    cursor.execute("INSERT INTO `favorites` (`user_id`, `product_id`, `size`, `created_at`) VALUES (%s, %s, %s, NOW());", (user_id, product_id, size))
                    # 右辺の結果（"added"）を変数 action に代入して以降の処理で使います
                    action = "added"
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "action": action, "product_id": product_id, "size": size}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# ==============================================================================
#  7. 保存済みコーディネート（ルックブック）API (/api/outfits/*)
# ==============================================================================
# URL パス「/api/outfits/<int:user_id>」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/outfits/<int:user_id>', methods=['GET'])
# 指定 user_id が保存したコーディネート（saved_outfits）を新しい順で全件取得します
# ==========================================================================
# 【関数】get_user_outfits(user_id)
# 【役割】ログイン中会員の保存済みコーディネート（ルックブック）一覧を返す取得API
# 【具体的な処理内容】
#   ・saved_outfits のJSON文字列を復元して新しい順の配列で返却します
# ==========================================================================
def get_user_outfits(user_id):
    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # saved_outfits テーブルから対象ユーザーの保存済みコーデを新しい順で全取得します
            cursor.execute("SELECT * FROM `saved_outfits` WHERE `user_id` = %s ORDER BY `id` DESC;", (user_id,))
            # SQL 検索で見つかった全行データを辞書のリストとして変数 rows に受け取ります
            rows = cursor.fetchall()
            # 右辺の結果（[]）を変数 outfits に代入して以降の処理で使います
            outfits = []
            # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for r in rows）
            for r in rows:
                # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
                try:
                    # MySQL に保存されていた JSON 文字列を Python の辞書/配列オブジェクトへ復元し items_parsed に入れます
                    items_parsed = json.loads(r['items_json'])
                # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
                except Exception:
                    # 右辺の結果（{}）を変数 items_parsed に代入して以降の処理で使います
                    items_parsed = {}
                # 整形・抽出した 1 件分のデータを結果リスト outfits の末尾に追加します
                outfits.append({
                    # レコード・商品・アイテムを識別する ID
                    "id": r['outfit_uid'],
                    # レスポンス／設定辞書の 'title' 項目をセットします
                    "title": r['title'],
                    # 注文日時（YYYY/MM/DD HH:MM 形式文字列）
                    "date": r['date'],
                    # レスポンス／設定辞書の 'comment' 項目をセットします
                    "comment": r['comment'] or "",
                    # 含まれる商品アイテムリスト配列
                    "items": items_parsed
                })
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "outfits": outfits}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/outfits/save」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/outfits/save', methods=['POST'])
# 作成したコーディネートを MySQL saved_outfits へ保存（同IDがあれば上書き更新）します
# ==========================================================================
# 【関数】save_user_outfit()
# 【役割】試着室で組んだコーディネートをMySQL saved_outfits へ保存・更新するAPI
# 【具体的な処理内容】
#   ・outfit_uid 重複時は上書き更新し、新規ならレコードを追加します
# ==========================================================================
def save_user_outfit():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(req.get('user_id'))
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400
    # 右辺の結果（req.get('id') or f"outfit-{int(datetime.now()）を変数 outfit_uid に代入して以降の処理で使います
    outfit_uid = req.get('id') or f"outfit-{int(datetime.now().timestamp()*1000)}"
    # 右辺の結果（req.get('title', 'マイスタイリングコーデ')）を変数 title に代入して以降の処理で使います
    title = req.get('title', 'マイスタイリングコーデ')
    # 右辺の結果（req.get('date', datetime.now().strftime('%Y/%）を変数 date_str に代入して以降の処理で使います
    date_str = req.get('date', datetime.now().strftime('%Y/%m/%d'))
    # 右辺の結果（req.get('comment', '')）を変数 comment に代入して以降の処理で使います
    comment = req.get('comment', '')
    # 右辺の結果（req.get('items', {})）を変数 items に代入して以降の処理で使います
    items = req.get('items', {})

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 不正なユーザーIDや退会済み会員への操作を防ぐため、users テーブルに会員が実在するか確認します
            cursor.execute("SELECT `id` FROM `users` WHERE `id` = %s;", (user_id,))
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not cursor.fetchone():
                # 指定した会員や商品が見つからない旨を HTTP 404 (Not Found) で返します
                return jsonify({"status": "error", "message": "該当会員が見つかりません。"}), 404
            # saved_outfits テーブルへコーデ名・日付・AIコメント・着用アイテムJSONを登録・更新します
            insert_sql = """
            INSERT INTO `saved_outfits` (`user_id`, `outfit_uid`, `title`, `date`, `comment`, `items_json`, `created_at`)
            VALUES (%s, %s, %s, %s, %s, %s, NOW())
            ON DUPLICATE KEY UPDATE
                `title` = VALUES(`title`),
                `date` = VALUES(`date`),
                `comment` = VALUES(`comment`),
                `items_json` = VALUES(`items_json`);
            """
            # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
            cursor.execute(insert_sql, (user_id, outfit_uid, title, date_str, comment, json.dumps(items)))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # 新規作成完了を示す HTTP ステータス 201 (Created) と共に JSON データを返却します
        return jsonify({"status": "success", "message": f"「{title}」をMySQLに保存しました。"}), 201
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/outfits/delete/<outfit_uid>」（HTTP メソッド: DELETE）へのリクエストを下の関数へ割り当てます
@app.route('/api/outfits/delete/<outfit_uid>', methods=['DELETE'])
# 指定されたコーディネート（outfit_uid）を本人のレコードに限定して削除します
# ==========================================================================
# 【関数】delete_user_outfit(outfit_uid)
# 【役割】指定した保存済みコーディネートをMySQLから削除するAPI
# 【具体的な処理内容】
#   ・本人の user_id と outfit_uid が一致するレコードだけを安全に削除します
# ==========================================================================
def delete_user_outfit(outfit_uid):
    # クエリパラメータ（?user_id=...）やリクエスト本体から未検証のままID文字列を取り出します
    raw_uid = request.args.get('user_id', None)
    # 条件式（if not raw_uid）が成り立つかチェックして処理を分岐します
    if not raw_uid:
        # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
        req = request.get_json(silent=True) or {}
        # クエリパラメータ（?user_id=...）やリクエスト本体から未検証のままID文字列を取り出します
        raw_uid = req.get('user_id')
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(raw_uid)
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 指定したコーディネートIDかつ本人のレコードだけを saved_outfits テーブルから削除します
            cursor.execute("DELETE FROM `saved_outfits` WHERE `outfit_uid` = %s AND `user_id` = %s;", (outfit_uid, user_id))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "message": "コーディネートを削除しました。"}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# ==============================================================================
#  8. マイクローゼット API (/api/closet/*)
# ==============================================================================
# URL パス「/api/closet/<user_id>」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/closet/<user_id>', methods=['GET'])
# 指定 user_id のマイクローゼット服（登録服＋購入済み服）を MySQL closet_items から取得します
# ==========================================================================
# 【関数】get_user_closet(user_id)
# 【役割】ログイン中会員の手持ち服一覧（登録品＋サイト購入品）を返す取得API
# 【具体的な処理内容】
#   ・closet_items から性別・購入フラグ・画像URLを含む全項目を新しい順で返します
# ==========================================================================
def get_user_closet(user_id):
    # URL等で受け取ったユーザーIDが1以上の正しい整数か検証して変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    uid = parse_user_id(user_id)
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not uid:
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "user_id": user_id, "closet_items": [], "total_items": 0}), 200

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # closet_items テーブルから対象ユーザーの登録服・購入済み服を新しい順で取得します
            cursor.execute(
                "SELECT `id`, `user_id`, `item_uid`, `product_id`, `name`, `category`, `gender`, `color`, `season`, `image_url` as `image`, `is_owned`, `is_purchased`, `price`, `purchase_date`, `created_at` FROM `closet_items` WHERE `user_id` = %s ORDER BY `id` DESC;",
                (uid,)
            )
            # SQL 検索で見つかった全行データを辞書のリストとして変数 items に受け取ります
            items = cursor.fetchall()
            # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
            return jsonify({
                # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
                "status": "success",
                # 処理対象となっている会員の一意な数値 ID
                "user_id": uid,
                # レスポンス／設定辞書の 'closet_items' 項目をセットします
                "closet_items": items,
                # レスポンス／設定辞書の 'total_items' 項目をセットします
                "total_items": len(items)
            # 直前で組み立てた JSON 辞書と HTTP ステータスコード 200 をセットでクライアントへ返却します
            }), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] クローゼット取得エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/closet/add」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/closet/add', methods=['POST'])
# ユーザーが登録した手持ち服データ（画像DataURL等含む）を MySQL closet_items へ保存・更新します
# ==========================================================================
# 【関数】add_to_closet()
# 【役割】手持ち服（登録写真・カテゴリ・性別）をMySQL closet_items へ保存・更新するAPI
# 【具体的な処理内容】
#   ・同一 item_uid が既にあれば上書き更新し、新規なら追加して保存結果を返します
# ==========================================================================
def add_to_closet():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(req.get('user_id'))
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400
    # 右辺の結果（req.get('name', '').strip()）を変数 name に代入して以降の処理で使います
    name = req.get('name', '').strip()
    # 右辺の結果（req.get('category', 'BOTTOMS')）を変数 category に代入して以降の処理で使います
    category = req.get('category', 'BOTTOMS')
    # 性別（MEN / WOMEN）を受け取り正規化します
    gender = str(req.get('gender') or 'MEN').strip().upper()
    # 条件（gender not in ('MEN', 'WOMEN')）が成り立つか判定し、該当する場合の処理を実行します
    if gender not in ('MEN', 'WOMEN'):
        # 変数・項目 gender に最新の値を代入・更新します
        gender = 'MEN'
    # 右辺の結果（req.get('color', 'BLACK')）を変数 color に代入して以降の処理で使います
    color = req.get('color', 'BLACK')
    # 右辺の結果（req.get('season', '通年')）を変数 season に代入して以降の処理で使います
    season = req.get('season', '通年')
    # 右辺の結果（req.get('image', '')）を変数 image_url に代入して以降の処理で使います
    image_url = req.get('image', '')
    # 右辺の結果（req.get('id') or f"c-{int(datetime.now().time）を変数 item_uid に代入して以降の処理で使います
    item_uid = req.get('id') or f"c-{int(datetime.now().timestamp()*1000)}"
    # 右辺の結果（req.get('productId', None)）を変数 product_id に代入して以降の処理で使います
    product_id = req.get('productId', None)
    # 右辺の結果（1 if req.get('isOwned', True) else 0）を変数 is_owned に代入して以降の処理で使います
    is_owned = 1 if req.get('isOwned', True) else 0
    # 右辺の結果（1 if req.get('isPurchased', False) else 0）を変数 is_purchased に代入して以降の処理で使います
    is_purchased = 1 if req.get('isPurchased', False) else 0
    # 右辺の結果（int(req.get('price', 0))）を変数 price に代入して以降の処理で使います
    price = int(req.get('price', 0))
    # 右辺の結果（req.get('purchaseDate', '')）を変数 purchase_date に代入して以降の処理で使います
    purchase_date = req.get('purchaseDate', '')

    # 条件式（if not name）が成り立つかチェックして処理を分岐します
    if not name:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "服の名前は必須です。"}), 400

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 不正なユーザーIDや退会済み会員への操作を防ぐため、users テーブルに会員が実在するか確認します
            cursor.execute("SELECT `id` FROM `users` WHERE `id` = %s;", (user_id,))
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not cursor.fetchone():
                # 指定した会員や商品が見つからない旨を HTTP 404 (Not Found) で返します
                return jsonify({"status": "error", "message": "該当会員が見つかりません。"}), 404
            # closet_items テーブルへ購入商品や手持ち服を登録します（同一キー重複時は項目を上書き更新）
            insert_sql = """
            INSERT INTO `closet_items` (
                `user_id`, `item_uid`, `product_id`, `name`, `category`, `gender`, `color`,
                `season`, `image_url`, `is_owned`, `is_purchased`, `price`, `purchase_date`, `created_at`
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
            ON DUPLICATE KEY UPDATE
                `name` = VALUES(`name`),
                `category` = VALUES(`category`),
                `gender` = VALUES(`gender`),
                `color` = VALUES(`color`),
                `season` = VALUES(`season`),
                `image_url` = VALUES(`image_url`);
            """
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute(insert_sql, (
                # 後続処理に必要なデータ整形・API補助処理を実行します
                user_id, item_uid, product_id, name, category, gender, color,
                # 後続処理に必要なデータ整形・API補助処理を実行します
                season, image_url, is_owned, is_purchased, price, purchase_date
            ))
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()

        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "success",
            # レスポンス／設定辞書のキー「message」の値を設定します
            "message": f"「{name}」をMySQLクローゼットに保存しました。",
            # レスポンス／設定辞書のキー「item」の値を設定します
            "item": {
                # レスポンス／設定辞書のキー「id」の値を設定します
                "id": item_uid,
                # レスポンス／設定辞書のキー「name」の値を設定します
                "name": name,
                # レスポンス／設定辞書のキー「category」の値を設定します
                "category": category,
                # レスポンス／設定辞書のキー「gender」の値を設定します
                "gender": gender,
                # レスポンス／設定辞書のキー「color」の値を設定します
                "color": color,
                # レスポンス／設定辞書のキー「season」の値を設定します
                "season": season,
                # 商品・服画像の URL / パス文字列
                "image": image_url,
                # レスポンス／設定辞書の 'isOwned' 項目をセットします
                "isOwned": bool(is_owned),
                # レスポンス／設定辞書の 'isPurchased' 項目をセットします
                "isPurchased": bool(is_purchased),
                # 販売価格（円・整数）
                "price": price,
                # レスポンス／設定辞書の 'purchaseDate' 項目をセットします
                "purchaseDate": purchase_date
            }
        # 直前で組み立てた JSON 辞書と HTTP ステータスコード 201 をセットでクライアントへ返却します
        }), 201
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] クローゼット保存エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/closet/delete/<item_uid>」（HTTP メソッド: DELETE）へのリクエストを下の関数へ割り当てます
@app.route('/api/closet/delete/<item_uid>', methods=['DELETE'])
# 指定 item_uid の手持ち服を本人の user_id 条件付きで削除します
# ==========================================================================
# 【関数】delete_closet_item(item_uid)
# 【役割】指定した手持ち服をMySQL closet_items から削除するAPI
# 【具体的な処理内容】
#   ・本人の user_id と item_uid が一致するレコードのみを削除します
# ==========================================================================
def delete_closet_item(item_uid):
    # クエリパラメータ（?user_id=...）やリクエスト本体から未検証のままID文字列を取り出します
    raw_uid = request.args.get('user_id', None)
    # 条件式（if not raw_uid）が成り立つかチェックして処理を分岐します
    if not raw_uid:
        # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
        req = request.get_json(silent=True) or {}
        # クエリパラメータ（?user_id=...）やリクエスト本体から未検証のままID文字列を取り出します
        raw_uid = req.get('user_id')
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(raw_uid)
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 指定したアイテムIDかつ本人の服だけを closet_items テーブルから削除します
            cursor.execute("DELETE FROM `closet_items` WHERE `item_uid` = %s AND `user_id` = %s;", (item_uid, user_id))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "message": "クローゼットからアイテムを削除しました。"}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# ==============================================================================
#  9. アカウント別ショッピングカート同期 API (/api/cart/*)
# ==============================================================================
# URL パス「/api/cart/<int:user_id>」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/cart/<int:user_id>', methods=['GET'])
# 指定 user_id のショッピングカート内容（cart_items テーブル）を取得して返します
# ==========================================================================
# 【関数】get_user_cart(user_id)
# 【役割】ログイン中会員のショッピングカート中身をMySQL cart_items から返す取得API
# 【具体的な処理内容】
#   ・最新のカート内商品・サイズ・数量・単価・画像URLを配列で返却します
# ==========================================================================
def get_user_cart(user_id):
    # URL等で受け取ったユーザーIDが1以上の正しい整数か検証して変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    uid = parse_user_id(user_id)
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not uid:
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "items": []}), 200

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 指定ユーザーの cart_items テーブルからカート内商品を登録順に取り出します
            cursor.execute(
                """
                SELECT `product_id`, `name`, `category`, `size`, `price`, `quantity`, `image_url`
                FROM `cart_items`
                WHERE `user_id` = %s
                ORDER BY `id` ASC;
                """,
                # 配列要素または直前の SQL プレースホルダへ渡す値（(uid,)）です
                (uid,)
            )
            # SQL 検索で見つかった全行データを辞書のリストとして変数 rows に受け取ります
            rows = cursor.fetchall()
            # 右辺の結果（[）を変数 items に代入して以降の処理で使います
            items = [
                # リストや返却データへ格納する新しい辞書（キーと値のペア）の記述を開始します
                {
                    # レコード・商品・アイテムを識別する ID
                    "id": int(r['product_id']),
                    # 表示名称
                    "name": r['name'],
                    # 部位・商品カテゴリ（OUTER / TOPS / BOTTOMS）
                    "category": r['category'] or 'TOPS',
                    # 選択サイズ名（XS / S / M / L / XL 等）
                    "size": r['size'] or 'M',
                    # 販売価格（円・整数）
                    "price": int(r['price'] or 0),
                    # 数量（個数）
                    "quantity": int(r['quantity'] or 1),
                    # 商品・服画像の URL / パス文字列
                    "image": r['image_url'] or ''
                }
                # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for r in row）
                for r in rows
            ]
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "user_id": uid, "items": items}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] カート取得エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/cart/sync」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/cart/sync', methods=['POST'])
# クライアントから受け取ったカート一覧を重複統合して MySQL cart_items へ安全に同期保存します
# ==========================================================================
# 【関数】sync_user_cart()
# 【役割】フロント側のカート配列全体をMySQL cart_items へ一括同期保存するAPI
# 【具体的な処理内容】
#   ・既存カートを入れ替え、user_id・商品・サイズ単位で最新数量を確定保存します
# ==========================================================================
def sync_user_cart():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(req.get('user_id'))
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400

    # 右辺の結果（req.get('items', [])）を変数 raw_items に代入して以降の処理で使います
    raw_items = req.get('items', [])
    # 条件式（if not isinstance(raw_items, list)）が成り立つかチェックして処理を分岐します
    if not isinstance(raw_items, list):
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "itemsは配列である必要があります。"}), 400

    # 同一商品(product_id + size)の重複行を数量加算で 1 つにまとめる作業用辞書です
    merged_map = {}
    # 画面上の表示順序を維持するため、初出キーの順番を記録する配列を用意します
    ordered_keys = []
    # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for it in raw_items）
    for it in raw_items:
        # 条件式（if not isinstance(it, dict)）が成り立つかチェックして処理を分岐します
        if not isinstance(it, dict):
            # 不正または数量0の項目だったためこのループ回をスキップして次の要素へ進みます
            continue
        # 右辺の結果（it.get('id', it.get('product_id'))）を変数 pid に代入して以降の処理で使います
        pid = it.get('id', it.get('product_id'))
        # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
        try:
            # 右辺の結果（int(pid)）を変数 pid_int に代入して以降の処理で使います
            pid_int = int(pid)
        # 型変換エラー等（(TypeError, ValueError)）を捕捉した場合のフォールバック処理です
        except (TypeError, ValueError):
            # 不正または数量0の項目だったためこのループ回をスキップして次の要素へ進みます
            continue
        # 右辺の結果（int(it.get('quantity', 1) or 1)）を変数 qty に代入して以降の処理で使います
        qty = int(it.get('quantity', 1) or 1)
        # 条件式（if qty <= 0）が成り立つかチェックして処理を分岐します
        if qty <= 0:
            # 不正または数量0の項目だったためこのループ回をスキップして次の要素へ進みます
            continue
        # 右辺の結果（str(it.get('size') or 'M')[:20]）を変数 size に代入して以降の処理で使います
        size = str(it.get('size') or 'M')[:20]
        # 右辺の結果（(pid_int, size)）を変数 key に代入して以降の処理で使います
        key = (pid_int, size)
        # 条件式（if key in merged_map）が成り立つかチェックして処理を分岐します
        if key in merged_map:
            # 既存の辞書・配列要素 merged_map[key]['quantity'] に qty を加算合計します
            merged_map[key]['quantity'] += qty
        # 上記の if / elif 条件に当てはまらなかった場合の分岐処理です
        else:
            # 整形・抽出した 1 件分のデータを結果リスト ordered_keys の末尾に追加します
            ordered_keys.append(key)
            # 辞書・マップ項目 merged_map[key] の値として新しい辞書オブジェクトを開始します
            merged_map[key] = {
                # レコード・商品・アイテムを識別する ID
                "id": pid_int,
                # 表示名称
                "name": str(it.get('name') or '商品')[:255],
                # 部位・商品カテゴリ（OUTER / TOPS / BOTTOMS）
                "category": str(it.get('category') or 'TOPS')[:50],
                # 選択サイズ名（XS / S / M / L / XL 等）
                "size": size,
                # 販売価格（円・整数）
                "price": int(it.get('price') or 0),
                # 数量（個数）
                "quantity": qty,
                # 商品・服画像の URL / パス文字列
                "image": str(it.get('image') or '')
            }

    # 重複統合と型チェックが終わった正規化済みカートアイテム一覧を作ります
    normalized_items = [merged_map[k] for k in ordered_keys]

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 不正なユーザーIDや退会済み会員への操作を防ぐため、users テーブルに会員が実在するか確認します
            cursor.execute("SELECT `id` FROM `users` WHERE `id` = %s;", (user_id,))
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not cursor.fetchone():
                # 指定した会員や商品が見つからない旨を HTTP 404 (Not Found) で返します
                return jsonify({"status": "error", "message": "該当会員が見つかりません。"}), 404

            # カート内容を入れ替え・または注文確定により空にするため対象ユーザーの cart_items を全削除します
            cursor.execute("DELETE FROM `cart_items` WHERE `user_id` = %s;", (user_id,))
            # 条件式（if normalized_items）が成り立つかチェックして処理を分岐します
            if normalized_items:
                # cart_items テーブルへ正規化したカート内の各商品を 1 行ずつ登録します
                insert_sql = """
                INSERT INTO `cart_items` (
                    `user_id`, `product_id`, `name`, `category`, `size`, `price`, `quantity`, `image_url`
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s);
                """
                # リスト・配列から要素を 1 件ずつ順番に取り出してループ処理します（for item in normalized_items）
                for item in normalized_items:
                    # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
                    cursor.execute(insert_sql, (
                        # 配列要素または直前の SQL プレースホルダへ渡す値（user_id, item['id'], item['name'], item['cate）です
                        user_id, item['id'], item['name'], item['category'],
                        # SQL プレースホルダ(%s)や関数引数へ順番どおりに渡すデータ値（item['size'], item['price'], item['quantity'], item['image']）です
                        item['size'], item['price'], item['quantity'], item['image']
                    ))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
        return jsonify({
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "success",
            # ユーザー画面またはログに表示する処理結果・エラー案内メッセージ
            "message": "カートをMySQLに同期しました。",
            # 処理対象となっている会員の一意な数値 ID
            "user_id": user_id,
            # 含まれる商品アイテムリスト配列
            "items": normalized_items
        # 直前で組み立てた JSON 辞書と HTTP ステータスコード 200 をセットでクライアントへ返却します
        }), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] カート保存エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/cart/<int:user_id>」（HTTP メソッド: DELETE）へのリクエストを下の関数へ割り当てます
@app.route('/api/cart/<int:user_id>', methods=['DELETE'])
# 指定 user_id のショッピングカートをすべて空にする DELETE API 関数です
# ==========================================================================
# 【関数】clear_user_cart(user_id)
# 【役割】ログイン中会員のショッピングカートを空にする削除API
# 【具体的な処理内容】
#   ・対象 user_id の cart_items レコードを全件削除します
# ==========================================================================
def clear_user_cart(user_id):
    # URL等で受け取ったユーザーIDが1以上の正しい整数か検証して変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    uid = parse_user_id(user_id)
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not uid:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # カート内容を入れ替え・または注文確定により空にするため対象ユーザーの cart_items を全削除します
            cursor.execute("DELETE FROM `cart_items` WHERE `user_id` = %s;", (uid,))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "message": "カートをクリアしました。"}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# ==============================================================================
# マネキン着用状態・位置調整永続化 API (/api/studio-state/*)
# ==============================================================================
# 試着マネキンの初期状態（3部位すべて未着用の空辞書）です
DEFAULT_STUDIO_OUTFIT = {"outer": None, "tops": None, "bottoms": None}
# 部位ごとの初期位置ズレ(X/Y)・拡大率・サイズ設定辞書です
DEFAULT_FITTING_OFFSETS = {
    # レスポンス／設定辞書の 'tops' 項目をセットします
    "tops": {"x": 0, "y": 0, "scale": 100, "brandSize": "M", "customScale": 100},
    # レスポンス／設定辞書の 'outer' 項目をセットします
    "outer": {"x": 0, "y": 0, "scale": 100, "brandSize": "M", "customScale": 100},
    # レスポンス／設定辞書の 'bottoms' 項目をセットします
    "bottoms": {"x": 0, "y": 0, "scale": 100, "brandSize": "M", "customScale": 100}
}

# URL パス「/api/studio-state/<int:user_id>」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/api/studio-state/<int:user_id>', methods=['GET'])
# マネキンの着用中3部位・位置拡大微調整を MySQL user_studio_states から復元します
# ==========================================================================
# 【関数】get_user_studio_state(user_id)
# 【役割】会員の前回の試着室状態（着用服と位置・倍率調整値）をMySQLから復元するAPI
# 【具体的な処理内容】
#   ・user_studio_states のJSONを復元して返却し、未保存時は初期空状態を返します
# ==========================================================================
def get_user_studio_state(user_id):
    # URL等で受け取ったユーザーIDが1以上の正しい整数か検証して変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    uid = parse_user_id(user_id)
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not uid:
        # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
        return jsonify({
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "success",
            # MySQL 上にこのユーザー向けの保存データが既に存在するか（True/False）
            "exists": False,
            # マネキンの現在着用スロット・位置拡大オフセットをまとめたオブジェクト
            "studio_state": {
                # マネキン3部位（outer/tops/bottoms）に着用中のアイテム情報
                "current_outfit": DEFAULT_STUDIO_OUTFIT,
                # 部位ごとの X/Y 位置ズレ・拡大率・ブランドサイズ設定データ
                "fitting_offsets": DEFAULT_FITTING_OFFSETS
            }
        # 直前で組み立てた JSON 辞書と HTTP ステータスコード 200 をセットでクライアントへ返却します
        }), 200

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # user_studio_states テーブルから対象ユーザーの試着状態（着用服・調整値JSON）を取得します
            cursor.execute(
                # 上のカーソルで実行する SELECT 検索 SQL 文です（%s に下のパラメータが安全に埋め込まれます）
                "SELECT `current_outfit_json`, `fitting_offsets_json` FROM `user_studio_states` WHERE `user_id` = %s;",
                # 配列要素または直前の SQL プレースホルダへ渡す値（(uid,)）です
                (uid,)
            )
            # SQL 検索結果の先頭 1 行を辞書として変数 row に受け取ります（0件時は None）
            row = cursor.fetchone()
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not row:
                # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
                return jsonify({
                    # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
                    "status": "success",
                    # 処理対象となっている会員の一意な数値 ID
                    "user_id": uid,
                    # MySQL 上にこのユーザー向けの保存データが既に存在するか（True/False）
                    "exists": False,
                    # マネキンの現在着用スロット・位置拡大オフセットをまとめたオブジェクト
                    "studio_state": {
                        # マネキン3部位（outer/tops/bottoms）に着用中のアイテム情報
                        "current_outfit": DEFAULT_STUDIO_OUTFIT,
                        # 部位ごとの X/Y 位置ズレ・拡大率・ブランドサイズ設定データ
                        "fitting_offsets": DEFAULT_FITTING_OFFSETS
                    }
                # 直前で組み立てた JSON 辞書と HTTP ステータスコード 200 をセットでクライアントへ返却します
                }), 200

            # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
            try:
                # MySQL に保存されていた JSON 文字列を Python の辞書/配列オブジェクトへ復元し outfit に入れます
                outfit = json.loads(row['current_outfit_json']) if row.get('current_outfit_json') else dict(DEFAULT_STUDIO_OUTFIT)
            # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
            except Exception:
                # 右辺の結果（dict(DEFAULT_STUDIO_OUTFIT)）を変数 outfit に代入して以降の処理で使います
                outfit = dict(DEFAULT_STUDIO_OUTFIT)
            # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
            try:
                # MySQL に保存されていた JSON 文字列を Python の辞書/配列オブジェクトへ復元し offsets に入れます
                offsets = json.loads(row['fitting_offsets_json']) if row.get('fitting_offsets_json') else dict(DEFAULT_FITTING_OFFSETS)
            # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
            except Exception:
                # 右辺の結果（dict(DEFAULT_FITTING_OFFSETS)）を変数 offsets に代入して以降の処理で使います
                offsets = dict(DEFAULT_FITTING_OFFSETS)

        # JSON 形式のレスポンス（HTTP ステータスコード付き）をフロントエンドへ返却します
        return jsonify({
            # API 処理の結果ステータス（'success' / 'error' / 'ok' / 'warning'）
            "status": "success",
            # 処理対象となっている会員の一意な数値 ID
            "user_id": uid,
            # MySQL 上にこのユーザー向けの保存データが既に存在するか（True/False）
            "exists": True,
            # マネキンの現在着用スロット・位置拡大オフセットをまとめたオブジェクト
            "studio_state": {
                # マネキン3部位（outer/tops/bottoms）に着用中のアイテム情報
                "current_outfit": outfit,
                # 部位ごとの X/Y 位置ズレ・拡大率・ブランドサイズ設定データ
                "fitting_offsets": offsets
            }
        # 直前で組み立てた JSON 辞書と HTTP ステータスコード 200 をセットでクライアントへ返却します
        }), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] スタジオ状態取得エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# URL パス「/api/studio-state/save」（HTTP メソッド: POST）へのリクエストを下の関数へ割り当てます
@app.route('/api/studio-state/save', methods=['POST'])
# マネキンの試着中服・位置サイズ微調整を JSON 化して MySQL user_studio_states へ保存します
# ==========================================================================
# 【関数】save_user_studio_state()
# 【役割】試着室の着用アイテムと調整オフセットをMySQLへ永続保存するAPI
# 【具体的な処理内容】
#   ・ON DUPLICATE KEY UPDATE で会員ごとに最新の試着状態を1レコードで保持します
# ==========================================================================
def save_user_studio_state():
    # フロントエンドから送られた JSON リクエストボディを辞書で受け取ります（空なら空辞書 {}）
    req = request.get_json() or {}
    # 受信データから取り出したユーザーIDを「1以上の整数」に検証・変換します
    # 【関数呼出】parse_user_id()：受け取ったユーザーIDが「1以上の正しい整数」か検証して数値変換する
    user_id = parse_user_id(req.get('user_id'))
    # 有効な数値ユーザーIDが指定されていない場合のチェックです
    if not user_id:
        # 入力パラメータ不足・不正を示すエラー応答（HTTP 400 Bad Request）を JSON で返します
        return jsonify({"status": "error", "message": "有効なuser_idが必要です。"}), 400

    # 右辺の結果（req.get('current_outfit', DEFAULT_STUDIO_OUTF）を変数 current_outfit に代入して以降の処理で使います
    current_outfit = req.get('current_outfit', DEFAULT_STUDIO_OUTFIT)
    # 右辺の結果（req.get('fitting_offsets', DEFAULT_FITTING_OF）を変数 fitting_offsets に代入して以降の処理で使います
    fitting_offsets = req.get('fitting_offsets', DEFAULT_FITTING_OFFSETS)

    # get_db_connection() を呼んで MySQL データベースへの新しい接続を開きます
    # 【関数呼出】get_db_connection()：MySQLデータベース（manekin_db）への新しい接続を開く
    conn = get_db_connection()
    # MySQL へ接続できなかった（conn が None）場合に 500 エラーを返すためのチェックです
    if not conn:
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500

    # データベースエラーや想定外例外でサーバーが落ちないよう try ブロックで監視を開始します
    try:
        # MySQL に SQL 命令を送るためのカーソルを取得します（with ブロック終了時に自動解放されます）
        with conn.cursor() as cursor:
            # 不正なユーザーIDや退会済み会員への操作を防ぐため、users テーブルに会員が実在するか確認します
            cursor.execute("SELECT `id` FROM `users` WHERE `id` = %s;", (user_id,))
            # データベース上に該当レコードが見つからなかった場合のチェックです
            if not cursor.fetchone():
                # 指定した会員や商品が見つからない旨を HTTP 404 (Not Found) で返します
                return jsonify({"status": "error", "message": "該当会員が見つかりません。"}), 404

            # user_studio_states テーブルへ着用服・位置サイズ調整を登録（既存時は上書き更新）します
            upsert_sql = """
            INSERT INTO `user_studio_states` (
                `user_id`, `current_outfit_json`, `fitting_offsets_json`
            ) VALUES (%s, %s, %s)
            ON DUPLICATE KEY UPDATE
                `current_outfit_json` = VALUES(`current_outfit_json`),
                `fitting_offsets_json` = VALUES(`fitting_offsets_json`);
            """
            # カーソル経由で SQL クエリ（必要に応じて %s パラメータを安全に埋め込み）を MySQL へ実行します
            cursor.execute(upsert_sql, (
                # 配列要素または直前の SQL プレースホルダへ渡す値（user_id）です
                user_id,
                # 配列要素または直前の SQL プレースホルダへ渡す値（json.dumps(current_outfit, ensure_ascii=False）です
                json.dumps(current_outfit, ensure_ascii=False),
                # 配列要素または直前の SQL プレースホルダへ渡す値（json.dumps(fitting_offsets, ensure_ascii=Fals）です
                json.dumps(fitting_offsets, ensure_ascii=False)
            ))
        # ここまでの INSERT / UPDATE / DELETE 変更を MySQL へ正式に確定保存（コミット）します
        conn.commit()
        # 処理成功を示す HTTP ステータス 200 (OK) と共に JSON データをクライアントへ返却します
        return jsonify({"status": "success", "message": "スタジオ試着状態をMySQLに保存しました。"}), 200
    # try ブロック内で例外エラーが発生したときに安全にエラー応答へ切り替える受け皿です
    except Exception as e:
        # 途中でエラーが起きたため途中の変更をすべて取り消し（ロールバック）、データ不整合を防ぎます
        conn.rollback()
        # サーバーを起動しているコンソール（黒い画面）へ実行ログや案内メッセージを出力します
        print(f"[!] スタジオ状態保存エラー: {e}")
        # サーバー内部エラーまたは DB エラー（HTTP 500 Internal Server Error）を JSON で返します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功しても途中で return・エラーが起きても最後に必ず実行される後始末ブロックです
    finally:
        # 使い終わった MySQL データベース接続を閉じ、サーバーの接続リソースを解放します
        conn.close()

# ==============================================================================
#  11. 管理者サイト API（新商品追加・おすすめ商品変更・クーポン新規作成＆配布）
# ==============================================================================
_admin_tables_ensured = False


# ==========================================================================
# 【関数】ensure_admin_tables(conn=None)
# 【役割】管理者機能に必要な4テーブル（追加商品・おすすめ・クーポン・画像）を自動作成する係
# 【具体的な処理内容】
#   ・admin_custom_products / admin_featured_products / admin_coupon_campaigns / admin_product_images を保証します
# ==========================================================================
def ensure_admin_tables(conn=None):
    # 関数内でグローバル変数（_admin_tables_ensured）を参照・更新できるよう宣言します
    global _admin_tables_ensured
    # 条件（_admin_tables_ensured）が成り立つか判定し、該当する場合の処理を実行します
    if _admin_tables_ensured:
        # 処理結果（True）を呼び出し元へ返却します
        return True
    # 変数・項目 own_conn に最新の値を代入・更新します
    own_conn = conn is None
    # 条件（own_conn）が成り立つか判定し、該当する場合の処理を実行します
    if own_conn:
        # 変数・項目 conn に最新の値を代入・更新します
        conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果（False）を呼び出し元へ返却します
        return False
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_custom_products` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `gender` varchar(16) NOT NULL DEFAULT 'MEN',
                  `name` varchar(255) NOT NULL,
                  `name_en` varchar(255) NOT NULL DEFAULT '',
                  `category` varchar(32) NOT NULL DEFAULT 'TOPS',
                  `price` int(11) NOT NULL DEFAULT 0,
                  `image_url` longtext NOT NULL,
                  `is_new` tinyint(1) NOT NULL DEFAULT 1,
                  `is_featured` tinyint(1) NOT NULL DEFAULT 0,
                  `description` text DEFAULT NULL,
                  `material` varchar(255) NOT NULL DEFAULT '',
                  `sku` varchar(64) NOT NULL DEFAULT '',
                  `specs_json` text DEFAULT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`)
                ) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_featured_products` (
                  `product_id` int(11) NOT NULL,
                  `sort_order` int(11) NOT NULL DEFAULT 0,
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`product_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_coupon_campaigns` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `code` varchar(50) NOT NULL,
                  `name` varchar(255) NOT NULL,
                  `discount_rate` decimal(4,2) NOT NULL DEFAULT 0.10,
                  `discount_label` varchar(64) NOT NULL DEFAULT '10% OFF',
                  `target_type` varchar(20) NOT NULL DEFAULT 'all',
                  `distributed_count` int(11) NOT NULL DEFAULT 0,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  KEY `idx_campaign_code` (`code`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `admin_product_images` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `filename` varchar(128) NOT NULL,
                  `mime_type` varchar(64) NOT NULL DEFAULT 'image/png',
                  `image_data` longblob NOT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_admin_img_filename` (`filename`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # 購入商品のレビュー保存テーブル `product_reviews`
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `product_reviews` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `product_id` int(11) NOT NULL,
                  `user_id` int(11) NOT NULL,
                  `user_name` varchar(255) NOT NULL DEFAULT '会員',
                  `order_no` varchar(64) NOT NULL DEFAULT '',
                  `purchased_size` varchar(16) NOT NULL DEFAULT '',
                  `rating` tinyint(4) NOT NULL DEFAULT 5,
                  `title` varchar(255) NOT NULL,
                  `comment` text NOT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_review_user_order_prod` (`user_id`, `order_no`, `product_id`),
                  KEY `idx_review_product` (`product_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SHOW COLUMNS FROM `product_reviews` LIKE 'purchased_size';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `product_reviews` ADD COLUMN `purchased_size` varchar(16) NOT NULL DEFAULT '' AFTER `order_no`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 変数・項目 _admin_tables_ensured に最新の値を代入・更新します
        _admin_tables_ensured = True
        # 処理結果（True）を呼び出し元へ返却します
        return True
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者テーブル作成エラー: {e}")
        # 処理結果（False）を呼び出し元へ返却します
        return False
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 条件（own_conn and conn）が成り立つか判定し、該当する場合の処理を実行します
        if own_conn and conn:
            # 使い終わったMySQL接続を閉じてリソースを解放します
            conn.close()


# ==========================================================================
# 【関数】save_admin_product_image_to_storage(conn, image_url)
# 【役割】管理者アップロード画像をMySQLバイナリ保存し全端末配信用パスを返す係
# 【具体的な処理内容】
#   ・DataURLをデコードして admin_product_images へ永続保存し、api/images/custom/<file> を返します
# ==========================================================================
def save_admin_product_image_to_storage(conn, image_url):
    """
    管理者サイトでアップロードされた data:image/... Base64 を MySQL（admin_product_images）へ永続保存し、
    クラウド再起動・再デプロイでも消えない短い配信URL（api/images/custom/<filename>）を返します。
    ローカル開発環境では assets/images/custom/ へもミラー保存します。
    """
    # 条件（not image_url or not isinstance(image_url, str)）が成り立つか判定し、該当する場合の処理を実行します
    if not image_url or not isinstance(image_url, str):
        # 処理結果（image_url）を呼び出し元へ返却します
        return image_url
    # 変数・項目 m に最新の値を代入・更新します
    m = re.match(r'^data:image/([a-zA-Z0-9.+-]+);base64,(.+)$', image_url, re.DOTALL)
    # 条件（not m）が成り立つか判定し、該当する場合の処理を実行します
    if not m:
        # 処理結果（image_url）を呼び出し元へ返却します
        return image_url
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 subtype に最新の値を代入・更新します
        subtype = m.group(1).lower()
        # 条件（'png' in subtype）が成り立つか判定し、該当する場合の処理を実行します
        if 'png' in subtype:
            # 後続処理に必要なデータ整形・API補助処理を実行します
            ext, mime_type = 'png', 'image/png'
        # 前の条件に当てはまらず、別条件（'webp' in subtype）を満たす場合の分岐処理です
        elif 'webp' in subtype:
            # 後続処理に必要なデータ整形・API補助処理を実行します
            ext, mime_type = 'webp', 'image/webp'
        # 前の条件に当てはまらず、別条件（'gif' in subtype）を満たす場合の分岐処理です
        elif 'gif' in subtype:
            # 後続処理に必要なデータ整形・API補助処理を実行します
            ext, mime_type = 'gif', 'image/gif'
        # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
        else:
            # 後続処理に必要なデータ整形・API補助処理を実行します
            ext, mime_type = 'jpg', 'image/jpeg'

        # 変数・項目 raw_bytes に最新の値を代入・更新します
        raw_bytes = base64.b64decode(m.group(2))
        # 変数・項目 fname に最新の値を代入・更新します
        fname = f"prod_{datetime.now().strftime('%Y%m%d%H%M%S')}_{secrets.token_hex(4)}.{ext}"

        # 1. 共有MySQLへ永続保存（Render / Railway 等のエフェメラル環境でも画像が消えない）
        if conn:
            # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
            with conn.cursor() as cursor:
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    """
                    INSERT INTO `admin_product_images` (`filename`, `mime_type`, `image_data`, `created_at`)
                    VALUES (%s, %s, %s, NOW());
                    """,
                    (fname, mime_type, raw_bytes)
                )

        # 2. ローカルディスクにもミラー保存（書込不可環境では無視）
        try:
            # 変数・項目 custom_dir に最新の値を代入・更新します
            custom_dir = os.path.join(PROJECT_ROOT, 'assets', 'images', 'custom')
            # 後続処理に必要なデータ整形・API補助処理を実行します
            os.makedirs(custom_dir, exist_ok=True)
            # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
            with open(os.path.join(custom_dir, fname), 'wb') as f:
                # 後続処理に必要なデータ整形・API補助処理を実行します
                f.write(raw_bytes)
        # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
        except Exception:
            # 例外・条件時の処理なし（安全にスルー）を指定します
            pass

        # 処理結果（f"api/images/custom/{fname}"）を呼び出し元へ返却します
        return f"api/images/custom/{fname}"
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者商品画像の保存フォールバック: {e}")
        # 処理結果（image_url）を呼び出し元へ返却します
        return image_url


# ==========================================================================
# 【関数】serve_custom_product_image(filename)
# 【役割】MySQL（またはローカル）から管理者追加商品の画像を配信するHTTPエンドポイント
# 【具体的な処理内容】
#   ・安全なファイル名検証のうえ Content-Type とキャッシュヘッダ付きで画像バイト列を返します
# ==========================================================================
@app.route('/api/images/custom/<path:filename>', methods=['GET'])
def serve_custom_product_image(filename):
    """MySQL（admin_product_images）またはローカルディスクから管理者アップロード商品画像を配信します"""
    # 変数・項目 safe_name に最新の値を代入・更新します
    safe_name = os.path.basename(str(filename or ''))
    # 条件（not safe_name or not re.fullmatch(r'[A-Za-z0-…）が成り立つか判定し、該当する場合の処理を実行します
    if not safe_name or not re.fullmatch(r'[A-Za-z0-9._-]+', safe_name):
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "不正なファイル名です。"}), 400

    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（conn）が成り立つか判定し、該当する場合の処理を実行します
    if conn:
        # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
        try:
            # 後続処理に必要なデータ整形・API補助処理を実行します
            ensure_admin_tables(conn)
            # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
            with conn.cursor() as cursor:
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    "SELECT `mime_type`, `image_data` FROM `admin_product_images` WHERE `filename` = %s LIMIT 1;",
                    (safe_name,)
                )
                # SQL検索結果の先頭1行レコード（無ければNone）を取得します
                row = cursor.fetchone()
                # 条件（row and row.get('image_data')）が成り立つか判定し、該当する場合の処理を実行します
                if row and row.get('image_data'):
                    # 変数・項目 resp に最新の値を代入・更新します
                    resp = make_response(bytes(row['image_data']))
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    resp.headers['Content-Type'] = row.get('mime_type') or 'image/png'
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    resp.headers['Cache-Control'] = 'public, max-age=86400'
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    resp.headers['Access-Control-Allow-Origin'] = '*'
                    # 処理結果（resp）を呼び出し元へ返却します
                    return resp
        # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
        except Exception as e:
            # 実行状況や診断ログをサーバーコンソールへ出力します
            print(f"[!] DB商品画像取得エラー: {e}")
        # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
        finally:
            # 使い終わったMySQL接続を閉じてリソースを解放します
            conn.close()

    # DB未登録の旧ファイル向けローカルフォールバック
    custom_dir = os.path.join(PROJECT_ROOT, 'assets', 'images', 'custom')
    # 条件（os.path.isfile(os.path.join(custom_dir, safe_…）が成り立つか判定し、該当する場合の処理を実行します
    if os.path.isfile(os.path.join(custom_dir, safe_name)):
        # 変数・項目 resp に最新の値を代入・更新します
        resp = make_response(send_from_directory(custom_dir, safe_name))
        # 後続処理に必要なデータ整形・API補助処理を実行します
        resp.headers['Cache-Control'] = 'public, max-age=86400'
        # 後続処理に必要なデータ整形・API補助処理を実行します
        resp.headers['Access-Control-Allow-Origin'] = '*'
        # 処理結果（resp）を呼び出し元へ返却します
        return resp
    # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
    return jsonify({"status": "error", "message": "画像が見つかりませんでした。"}), 404


# ==========================================================================
# 【関数】sync_global_admin_coupons_for_user(conn, user_id)
# 【役割】全会員配布された未受取クーポンを既存・新規登録会員へ自動付与する同期係
# 【具体的な処理内容】
#   ・admin_coupon_campaigns の target_type='all' を確認し、未保有分だけを user_coupons へ追加します
# ==========================================================================
def sync_global_admin_coupons_for_user(conn, user_id):
    """管理者が全会員配布したクーポンを、まだ受け取っていない会員（後から登録した新規会員含む）へ自動付与します"""
    # 条件（not conn or not user_id）が成り立つか判定し、該当する場合の処理を実行します
    if not conn or not user_id:
        # 後続処理に必要なデータ整形・API補助処理を実行します
        return
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 後続処理に必要なデータ整形・API補助処理を実行します
        ensure_admin_tables(conn)
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute(
                "SELECT `code`, `name`, `discount_rate`, `discount_label` FROM `admin_coupon_campaigns` WHERE `target_type` = 'all' ORDER BY `id` ASC;"
            )
            # SQL検索で見つかった全レコードをリストとして受け取ります
            campaigns = cursor.fetchall() or []
            # 変数・項目 added に最新の値を代入・更新します
            added = 0
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for cp in campaigns:
                # 変数・項目 code に最新の値を代入・更新します
                code = cp.get('code') or ''
                # 条件（not code）が成り立つか判定し、該当する場合の処理を実行します
                if not code:
                    # この要素をスキップして次のループ反復へ進みます
                    continue
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    "SELECT `id` FROM `user_coupons` WHERE `user_id` = %s AND `code` = %s LIMIT 1;",
                    (user_id, code)
                )
                # 条件（cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
                if cursor.fetchone():
                    # この要素をスキップして次のループ反復へ進みます
                    continue
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    """
                    INSERT INTO `user_coupons` (`user_id`, `code`, `name`, `discount_rate`, `discount_label`, `is_used`, `created_at`)
                    VALUES (%s, %s, %s, %s, %s, 0, NOW());
                    """,
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    (user_id, code, cp.get('name') or '特別クーポン', cp.get('discount_rate') or 0.10, cp.get('discount_label') or '10% OFF')
                )
                # 変数・項目 added に最新の値を代入・更新します
                added += 1
            # 条件（added > 0）が成り立つか判定し、該当する場合の処理を実行します
            if added > 0:
                # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
                conn.commit()
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 全会員クーポン自動同期エラー: {e}")


# ==========================================================================
# 【関数】api_admin_get_store_config()
# 【役割】全顧客画面へ管理者追加商品とHOMEおすすめ4点設定を配信する共有API
# 【具体的な処理内容】
#   ・admin_custom_products と admin_featured_products をまとめてJSON返却します
# ==========================================================================
@app.route('/api/admin/store-config', methods=['GET'])
def api_admin_get_store_config():
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SELECT * FROM `admin_custom_products` ORDER BY `id` DESC;")
            # SQL検索で見つかった全レコードをリストとして受け取ります
            raw_products = cursor.fetchall() or []
            # 変数・項目 custom_products に最新の値を代入・更新します
            custom_products = []
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for p in raw_products:
                # 変数・項目 specs に最新の値を代入・更新します
                specs = []
                # 条件（p.get('specs_json')）が成り立つか判定し、該当する場合の処理を実行します
                if p.get('specs_json'):
                    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                    try:
                        # 変数・項目 parsed_specs に最新の値を代入・更新します
                        parsed_specs = json.loads(p['specs_json'])
                        # 条件（isinstance(parsed_specs, list)）が成り立つか判定し、該当する場合の処理を実行します
                        if isinstance(parsed_specs, list):
                            # 変数・項目 specs に最新の値を代入・更新します
                            specs = [str(s) for s in parsed_specs if str(s).strip()]
                    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                    except Exception:
                        # 変数・項目 specs に最新の値を代入・更新します
                        specs = []
                # 後続処理に必要なデータ整形・API補助処理を実行します
                custom_products.append({
                    # レスポンス／設定辞書のキー「id」の値を設定します
                    "id": int(p['id']),
                    # レスポンス／設定辞書のキー「gender」の値を設定します
                    "gender": p.get('gender') or 'MEN',
                    # レスポンス／設定辞書のキー「name」の値を設定します
                    "name": p.get('name') or '',
                    # レスポンス／設定辞書のキー「nameEn」の値を設定します
                    "nameEn": p.get('name_en') or '',
                    # レスポンス／設定辞書のキー「category」の値を設定します
                    "category": p.get('category') or 'TOPS',
                    # レスポンス／設定辞書のキー「price」の値を設定します
                    "price": int(p.get('price') or 0),
                    # レスポンス／設定辞書のキー「image」の値を設定します
                    "image": p.get('image_url') or '',
                    # レスポンス／設定辞書のキー「isNew」の値を設定します
                    "isNew": bool(p.get('is_new')),
                    # レスポンス／設定辞書のキー「isFeatured」の値を設定します
                    "isFeatured": bool(p.get('is_featured')),
                    # レスポンス／設定辞書のキー「description」の値を設定します
                    "description": p.get('description') or '',
                    # レスポンス／設定辞書のキー「material」の値を設定します
                    "material": p.get('material') or '',
                    # レスポンス／設定辞書のキー「sku」の値を設定します
                    "sku": p.get('sku') or f"MNK-CUSTOM-{p['id']}",
                    # レスポンス／設定辞書のキー「specs」の値を設定します
                    "specs": specs,
                    # レスポンス／設定辞書のキー「isCustom」の値を設定します
                    "isCustom": True,
                    # レスポンス／設定辞書のキー「createdAt」の値を設定します
                    "createdAt": p['created_at'].strftime('%Y/%m/%d %H:%M') if isinstance(p.get('created_at'), datetime) else ''
                })

            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SELECT `product_id` FROM `admin_featured_products` ORDER BY `sort_order` ASC, `product_id` ASC;")
            # SQL検索で見つかった全レコードをリストとして受け取ります
            feat_rows = cursor.fetchall() or []
            # 変数・項目 featured_ids に最新の値を代入・更新します
            featured_ids = [int(r['product_id']) for r in feat_rows]

        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "success",
            # レスポンス／設定辞書のキー「custom_products」の値を設定します
            "custom_products": custom_products,
            # レスポンス／設定辞書のキー「featured_ids」の値を設定します
            "featured_ids": featured_ids,
            # レスポンス／設定辞書のキー「has_featured_override」の値を設定します
            "has_featured_override": len(featured_ids) > 0
        # 後続処理に必要なデータ整形・API補助処理を実行します
        }), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者ストア設定取得エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_add_product()
# 【役割】管理者サイトから入力された新商品をMySQLと画像テーブルへ登録するAPI
# 【具体的な処理内容】
#   ・画像を永続保存して商品レコードを作成し、おすすめ指定時はおすすめ枠にも連動追加します
# ==========================================================================
@app.route('/api/admin/products', methods=['POST'])
def api_admin_add_product():
    # 変数・項目 req に最新の値を代入・更新します
    req = request.get_json(silent=True) or {}
    # 変数・項目 name に最新の値を代入・更新します
    name = str(req.get('name') or '').strip()
    # 変数・項目 name_en に最新の値を代入・更新します
    name_en = str(req.get('nameEn') or req.get('name_en') or '').strip()
    # 変数・項目 gender に最新の値を代入・更新します
    gender = str(req.get('gender') or 'MEN').upper()
    # 条件（gender not in ('MEN', 'WOMEN')）が成り立つか判定し、該当する場合の処理を実行します
    if gender not in ('MEN', 'WOMEN'):
        # 変数・項目 gender に最新の値を代入・更新します
        gender = 'MEN'
    # 変数・項目 category に最新の値を代入・更新します
    category = str(req.get('category') or 'TOPS').upper()
    # 条件（category not in ('OUTER', 'TOPS', 'BOTTOMS')）が成り立つか判定し、該当する場合の処理を実行します
    if category not in ('OUTER', 'TOPS', 'BOTTOMS'):
        # 変数・項目 category に最新の値を代入・更新します
        category = 'TOPS'
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 price に最新の値を代入・更新します
        price = max(0, int(req.get('price') or 0))
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception:
        # 変数・項目 price に最新の値を代入・更新します
        price = 0
    # 変数・項目 image_url に最新の値を代入・更新します
    image_url = str(req.get('image') or '').strip()
    # 変数・項目 is_new に最新の値を代入・更新します
    is_new = 1 if req.get('isNew', True) else 0
    # 変数・項目 is_featured に最新の値を代入・更新します
    is_featured = 1 if req.get('isFeatured', False) else 0
    # 変数・項目 description に最新の値を代入・更新します
    description = str(req.get('description') or '').strip()
    # 変数・項目 material に最新の値を代入・更新します
    material = str(req.get('material') or '').strip()
    # 変数・項目 sku に最新の値を代入・更新します
    sku = str(req.get('sku') or '').strip()
    # 変数・項目 specs に最新の値を代入・更新します
    specs = req.get('specs')
    # 条件（isinstance(specs, list)）が成り立つか判定し、該当する場合の処理を実行します
    if isinstance(specs, list):
        # 変数・項目 specs_list に最新の値を代入・更新します
        specs_list = [str(s).strip() for s in specs if str(s).strip()]
    # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
    else:
        # 変数・項目 specs_list に最新の値を代入・更新します
        specs_list = []

    # 条件（not name）が成り立つか判定し、該当する場合の処理を実行します
    if not name:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "商品名を入力してください。"}), 400
    # 条件（not image_url）が成り立つか判定し、該当する場合の処理を実行します
    if not image_url:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "商品画像を選択してください。"}), 400

    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # DataURL画像は共有MySQL（admin_product_images）へ永続保存し、全端末で配信できる短いパスにします
        image_url = save_admin_product_image_to_storage(conn, image_url)
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute(
                """
                INSERT INTO `admin_custom_products`
                (`gender`, `name`, `name_en`, `category`, `price`, `image_url`, `is_new`, `is_featured`, `description`, `material`, `sku`, `specs_json`, `created_at`)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW());
                """,
                # 後続処理に必要なデータ整形・API補助処理を実行します
                (gender, name, name_en, category, price, image_url, is_new, is_featured, description, material, sku, json.dumps(specs_list, ensure_ascii=False))
            )
            # 変数・項目 new_id に最新の値を代入・更新します
            new_id = int(cursor.lastrowid)
            # 条件（not sku）が成り立つか判定し、該当する場合の処理を実行します
            if not sku:
                # 変数・項目 sku に最新の値を代入・更新します
                sku = f"MNK-2026-C{new_id}"
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute("UPDATE `admin_custom_products` SET `sku` = %s WHERE `id` = %s;", (sku, new_id))

            # おすすめ指定ありの場合、既存のおすすめ設定テーブルがあれば先頭付近へ連動追加します
            if is_featured:
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute("SELECT `product_id` FROM `admin_featured_products` ORDER BY `sort_order` ASC;")
                # SQL検索で見つかった全レコードをリストとして受け取ります
                existing_feat = [int(r['product_id']) for r in (cursor.fetchall() or [])]
                # 条件（len(existing_feat) > 0）が成り立つか判定し、該当する場合の処理を実行します
                if len(existing_feat) > 0:
                    # 変数・項目 updated_feat に最新の値を代入・更新します
                    updated_feat = [new_id] + [pid for pid in existing_feat if pid != new_id]
                    # 変数・項目 updated_feat に最新の値を代入・更新します
                    updated_feat = updated_feat[:4]
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("DELETE FROM `admin_featured_products`;")
                    # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
                    for idx, pid in enumerate(updated_feat):
                        # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                        cursor.execute(
                            "INSERT INTO `admin_featured_products` (`product_id`, `sort_order`) VALUES (%s, %s);",
                            (pid, idx)
                        )
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 変数・項目 product_obj に最新の値を代入・更新します
        product_obj = {
            # レスポンス／設定辞書のキー「id」の値を設定します
            "id": new_id,
            # レスポンス／設定辞書のキー「gender」の値を設定します
            "gender": gender,
            # レスポンス／設定辞書のキー「name」の値を設定します
            "name": name,
            # レスポンス／設定辞書のキー「nameEn」の値を設定します
            "nameEn": name_en,
            # レスポンス／設定辞書のキー「category」の値を設定します
            "category": category,
            # レスポンス／設定辞書のキー「price」の値を設定します
            "price": price,
            # レスポンス／設定辞書のキー「image」の値を設定します
            "image": image_url,
            # レスポンス／設定辞書のキー「isNew」の値を設定します
            "isNew": bool(is_new),
            # レスポンス／設定辞書のキー「isFeatured」の値を設定します
            "isFeatured": bool(is_featured),
            # レスポンス／設定辞書のキー「description」の値を設定します
            "description": description,
            # レスポンス／設定辞書のキー「material」の値を設定します
            "material": material,
            # レスポンス／設定辞書のキー「sku」の値を設定します
            "sku": sku,
            # レスポンス／設定辞書のキー「specs」の値を設定します
            "specs": specs_list,
            # レスポンス／設定辞書のキー「isCustom」の値を設定します
            "isCustom": True
        }
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "product": product_obj}), 201
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # エラー発生のため途中のMySQL変更をすべて取り消し（ロールバック）ます
        conn.rollback()
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者商品追加エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_delete_product(product_id)
# 【役割】管理者追加商品をMySQL・画像テーブル・おすすめ枠から一括削除するAPI
# 【具体的な処理内容】
#   ・商品レコード・DB画像・ローカルミラー・おすすめ設定をまとめてクリーンアップします
# ==========================================================================
@app.route('/api/admin/products/<int:product_id>', methods=['DELETE'])
def api_admin_delete_product(product_id):
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 img_filename に最新の値を代入・更新します
        img_filename = None
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SELECT `image_url` FROM `admin_custom_products` WHERE `id` = %s;", (product_id,))
            # SQL検索結果の先頭1行レコード（無ければNone）を取得します
            row = cursor.fetchone()
            # 条件（row and isinstance(row.get('image_url'), str)）が成り立つか判定し、該当する場合の処理を実行します
            if row and isinstance(row.get('image_url'), str):
                # 変数・項目 raw_url に最新の値を代入・更新します
                raw_url = row['image_url'].strip()
                # 条件（raw_url.startswith('api/images/custom/') or r…）が成り立つか判定し、該当する場合の処理を実行します
                if raw_url.startswith('api/images/custom/') or raw_url.startswith('assets/images/custom/'):
                    # 変数・項目 img_filename に最新の値を代入・更新します
                    img_filename = os.path.basename(raw_url)
            # 条件（img_filename）が成り立つか判定し、該当する場合の処理を実行します
            if img_filename:
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute("DELETE FROM `admin_product_images` WHERE `filename` = %s;", (img_filename,))
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("DELETE FROM `admin_custom_products` WHERE `id` = %s;", (product_id,))
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("DELETE FROM `admin_featured_products` WHERE `product_id` = %s;", (product_id,))
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 条件（img_filename）が成り立つか判定し、該当する場合の処理を実行します
        if img_filename:
            # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
            try:
                # 変数・項目 custom_root に最新の値を代入・更新します
                custom_root = os.path.normpath(os.path.join(PROJECT_ROOT, 'assets', 'images', 'custom'))
                # 変数・項目 abs_path に最新の値を代入・更新します
                abs_path = os.path.normpath(os.path.join(custom_root, img_filename))
                # 条件（abs_path.startswith(custom_root) and os.path.…）が成り立つか判定し、該当する場合の処理を実行します
                if abs_path.startswith(custom_root) and os.path.isfile(abs_path):
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    os.remove(abs_path)
            # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
            except Exception:
                # 例外・条件時の処理なし（安全にスルー）を指定します
                pass
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "deleted_id": product_id}), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # エラー発生のため途中のMySQL変更をすべて取り消し（ロールバック）ます
        conn.rollback()
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者商品削除エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_update_featured()
# 【役割】HOMEおすすめ商品（最大4枠）の構成と並び順をMySQLへ保存更新するAPI
# 【具体的な処理内容】
#   ・admin_featured_products を最新の商品ID配列とsort_orderで入れ替えます
# ==========================================================================
@app.route('/api/admin/featured', methods=['PUT', 'POST'])
def api_admin_update_featured():
    # 変数・項目 req に最新の値を代入・更新します
    req = request.get_json(silent=True) or {}
    # 変数・項目 raw_ids に最新の値を代入・更新します
    raw_ids = req.get('featured_ids', [])
    # 条件（not isinstance(raw_ids, list)）が成り立つか判定し、該当する場合の処理を実行します
    if not isinstance(raw_ids, list):
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "featured_ids は配列で指定してください。"}), 400

    # 変数・項目 clean_ids に最新の値を代入・更新します
    clean_ids = []
    # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
    for x in raw_ids:
        # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
        try:
            # 変数・項目 pid に最新の値を代入・更新します
            pid = int(x)
            # 条件（pid > 0 and pid not in clean_ids）が成り立つか判定し、該当する場合の処理を実行します
            if pid > 0 and pid not in clean_ids:
                # 後続処理に必要なデータ整形・API補助処理を実行します
                clean_ids.append(pid)
        # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
        except Exception:
            # 例外・条件時の処理なし（安全にスルー）を指定します
            pass

    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("DELETE FROM `admin_featured_products`;")
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for idx, pid in enumerate(clean_ids):
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    "INSERT INTO `admin_featured_products` (`product_id`, `sort_order`) VALUES (%s, %s);",
                    (pid, idx)
                )
            # カスタム商品の is_featured フラグも同期します
            cursor.execute("UPDATE `admin_custom_products` SET `is_featured` = 0;")
            # 条件（clean_ids）が成り立つか判定し、該当する場合の処理を実行します
            if clean_ids:
                # 変数・項目 placeholders に最新の値を代入・更新します
                placeholders = ','.join(['%s'] * len(clean_ids))
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    f"UPDATE `admin_custom_products` SET `is_featured` = 1 WHERE `id` IN ({placeholders});",
                    # 後続処理に必要なデータ整形・API補助処理を実行します
                    tuple(clean_ids)
                )
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "featured_ids": clean_ids}), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # エラー発生のため途中のMySQL変更をすべて取り消し（ロールバック）ます
        conn.rollback()
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者おすすめ更新エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_list_users()
# 【役割】管理者サイトのクーポン個別配布向けに全登録会員と所持クーポン数を返すAPI
# 【具体的な処理内容】
#   ・users と user_coupons を集計結合して会員一覧を新しい順で返します
# ==========================================================================
@app.route('/api/admin/users', methods=['GET'])
def api_admin_list_users():
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("""
                SELECT u.`id`, u.`name`, u.`email`, u.`points`, u.`created_at`,
                       COALESCE(SUM(CASE WHEN c.`is_used` = 0 THEN 1 ELSE 0 END), 0) AS active_coupons
                FROM `users` u
                LEFT JOIN `user_coupons` c ON c.`user_id` = u.`id`
                GROUP BY u.`id`, u.`name`, u.`email`, u.`points`, u.`created_at`
                ORDER BY u.`id` DESC;
            """)
            # SQL検索で見つかった全レコードをリストとして受け取ります
            rows = cursor.fetchall() or []
            # 変数・項目 users_list に最新の値を代入・更新します
            users_list = []
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for r in rows:
                # 後続処理に必要なデータ整形・API補助処理を実行します
                users_list.append({
                    # レスポンス／設定辞書のキー「id」の値を設定します
                    "id": int(r['id']),
                    # レスポンス／設定辞書のキー「name」の値を設定します
                    "name": r.get('name') or '会員',
                    # レスポンス／設定辞書のキー「email」の値を設定します
                    "email": r.get('email') or '',
                    # レスポンス／設定辞書のキー「points」の値を設定します
                    "points": int(r.get('points') or 0),
                    # レスポンス／設定辞書のキー「activeCoupons」の値を設定します
                    "activeCoupons": int(r.get('active_coupons') or 0),
                    # レスポンス／設定辞書のキー「createdAt」の値を設定します
                    "createdAt": r['created_at'].strftime('%Y/%m/%d') if isinstance(r.get('created_at'), datetime) else ''
                })
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "users": users_list}), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者会員一覧取得エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_list_coupons()
# 【役割】管理者サイトの配布履歴とスマホ／デモ同期向けに全キャンペーン一覧を返すAPI
# 【具体的な処理内容】
#   ・admin_coupon_campaigns ごとの配布枚数・使用済み枚数を集計して返却します
# ==========================================================================
@app.route('/api/admin/coupons', methods=['GET'])
def api_admin_list_coupons():
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SELECT * FROM `admin_coupon_campaigns` ORDER BY `id` DESC;")
            # SQL検索で見つかった全レコードをリストとして受け取ります
            campaigns = cursor.fetchall() or []
            # 変数・項目 out に最新の値を代入・更新します
            out = []
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for cp in campaigns:
                # 変数・項目 code に最新の値を代入・更新します
                code = cp.get('code') or ''
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    "SELECT COUNT(*) AS total_cnt, COALESCE(SUM(CASE WHEN `is_used` = 1 THEN 1 ELSE 0 END), 0) AS used_cnt FROM `user_coupons` WHERE `code` = %s;",
                    (code,)
                )
                # SQL検索結果の先頭1行レコード（無ければNone）を取得します
                stat = cursor.fetchone() or {}
                # 後続処理に必要なデータ整形・API補助処理を実行します
                out.append({
                    # レスポンス／設定辞書のキー「id」の値を設定します
                    "id": int(cp['id']),
                    # レスポンス／設定辞書のキー「code」の値を設定します
                    "code": code,
                    # レスポンス／設定辞書のキー「name」の値を設定します
                    "name": cp.get('name') or '',
                    # レスポンス／設定辞書のキー「discount_rate」の値を設定します
                    "discount_rate": float(cp.get('discount_rate') or 0.10),
                    # レスポンス／設定辞書のキー「discount_label」の値を設定します
                    "discount_label": cp.get('discount_label') or '',
                    # レスポンス／設定辞書のキー「target_type」の値を設定します
                    "target_type": cp.get('target_type') or 'all',
                    # レスポンス／設定辞書のキー「distributed_count」の値を設定します
                    "distributed_count": int(stat.get('total_cnt') or cp.get('distributed_count') or 0),
                    # レスポンス／設定辞書のキー「used_count」の値を設定します
                    "used_count": int(stat.get('used_cnt') or 0),
                    # レスポンス／設定辞書のキー「created_at」の値を設定します
                    "created_at": cp['created_at'].strftime('%Y/%m/%d %H:%M') if isinstance(cp.get('created_at'), datetime) else ''
                })
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "campaigns": out}), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者クーポン一覧取得エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_distribute_coupon()
# 【役割】新規クーポンを作成し全会員または指定会員へ一斉配布する管理者API
# 【具体的な処理内容】
#   ・対象会員の user_coupons へ重複なしで付与し、キャンペーン履歴を保存します
# ==========================================================================
@app.route('/api/admin/coupons/distribute', methods=['POST'])
def api_admin_distribute_coupon():
    # 変数・項目 req に最新の値を代入・更新します
    req = request.get_json(silent=True) or {}
    # 変数・項目 code に最新の値を代入・更新します
    code = re.sub(r'[^A-Za-z0-9_-]', '', str(req.get('code') or '').strip().upper())[:40]
    # 変数・項目 name に最新の値を代入・更新します
    name = str(req.get('name') or '').strip()
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 discount_pct に最新の値を代入・更新します
        discount_pct = int(req.get('discount_pct') or round(float(req.get('discount_rate') or 0.10) * 100))
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception:
        # 変数・項目 discount_pct に最新の値を代入・更新します
        discount_pct = 10
    # 変数・項目 discount_pct に最新の値を代入・更新します
    discount_pct = max(1, min(90, discount_pct))
    # 変数・項目 discount_rate に最新の値を代入・更新します
    discount_rate = round(discount_pct / 100.0, 2)
    # 変数・項目 discount_label に最新の値を代入・更新します
    discount_label = str(req.get('discount_label') or f'{discount_pct}% OFF').strip()
    # 変数・項目 target_type に最新の値を代入・更新します
    target_type = 'selected' if str(req.get('target_type') or 'all') == 'selected' else 'all'
    # 変数・項目 raw_user_ids に最新の値を代入・更新します
    raw_user_ids = req.get('user_ids') or []

    # 条件（not code）が成り立つか判定し、該当する場合の処理を実行します
    if not code:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "クーポンコード（半角英数字）を入力してください。"}), 400
    # 条件（not name）が成り立つか判定し、該当する場合の処理を実行します
    if not name:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "クーポン名を入力してください。"}), 400

    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # 条件（target_type == 'selected'）が成り立つか判定し、該当する場合の処理を実行します
            if target_type == 'selected':
                # 変数・項目 target_uids に最新の値を代入・更新します
                target_uids = []
                # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
                for x in raw_user_ids:
                    # 変数・項目 uid に最新の値を代入・更新します
                    uid = parse_user_id(x)
                    # 条件（uid and uid not in target_uids）が成り立つか判定し、該当する場合の処理を実行します
                    if uid and uid not in target_uids:
                        # 後続処理に必要なデータ整形・API補助処理を実行します
                        target_uids.append(uid)
            # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
            else:
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute("SELECT `id` FROM `users`;")
                # SQL検索で見つかった全レコードをリストとして受け取ります
                target_uids = [int(r['id']) for r in (cursor.fetchall() or [])]

            # 変数・項目 inserted_cnt に最新の値を代入・更新します
            inserted_cnt = 0
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for uid in target_uids:
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    "SELECT `id` FROM `user_coupons` WHERE `user_id` = %s AND `code` = %s AND `is_used` = 0;",
                    (uid, code)
                )
                # 条件（cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
                if cursor.fetchone():
                    # この要素をスキップして次のループ反復へ進みます
                    continue
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    """
                    INSERT INTO `user_coupons` (`user_id`, `code`, `name`, `discount_rate`, `discount_label`, `is_used`, `created_at`)
                    VALUES (%s, %s, %s, %s, %s, 0, NOW());
                    """,
                    (uid, code, name, discount_rate, discount_label)
                )
                # 変数・項目 inserted_cnt に最新の値を代入・更新します
                inserted_cnt += 1

            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute(
                """
                INSERT INTO `admin_coupon_campaigns` (`code`, `name`, `discount_rate`, `discount_label`, `target_type`, `distributed_count`, `created_at`)
                VALUES (%s, %s, %s, %s, %s, %s, NOW());
                """,
                (code, name, discount_rate, discount_label, target_type, inserted_cnt)
            )
            # 変数・項目 campaign_id に最新の値を代入・更新します
            campaign_id = int(cursor.lastrowid)
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "success",
            # レスポンス／設定辞書のキー「campaign」の値を設定します
            "campaign": {
                # レスポンス／設定辞書のキー「id」の値を設定します
                "id": campaign_id,
                # レスポンス／設定辞書のキー「code」の値を設定します
                "code": code,
                # レスポンス／設定辞書のキー「name」の値を設定します
                "name": name,
                # レスポンス／設定辞書のキー「discount_rate」の値を設定します
                "discount_rate": discount_rate,
                # レスポンス／設定辞書のキー「discount_label」の値を設定します
                "discount_label": discount_label,
                # レスポンス／設定辞書のキー「target_type」の値を設定します
                "target_type": target_type,
                # レスポンス／設定辞書のキー「distributed_count」の値を設定します
                "distributed_count": inserted_cnt,
                # レスポンス／設定辞書のキー「used_count」の値を設定します
                "used_count": 0
            }
        # 後続処理に必要なデータ整形・API補助処理を実行します
        }), 201
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # エラー発生のため途中のMySQL変更をすべて取り消し（ロールバック）ます
        conn.rollback()
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者クーポン配布エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_admin_delete_coupon_campaign(campaign_id)
# 【役割】配布済みクーポンキャンペーンを取り消し・削除し未使用分を回収する管理者API
# 【具体的な処理内容】
#   ・user_coupons の未使用分（大文字小文字無視）とキャンペーン履歴を削除します
# ==========================================================================
@app.route('/api/admin/coupons/<int:campaign_id>', methods=['DELETE'])
def api_admin_delete_coupon_campaign(campaign_id):
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_admin_tables(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SELECT `code` FROM `admin_coupon_campaigns` WHERE `id` = %s;", (campaign_id,))
            # SQL検索結果の先頭1行レコード（無ければNone）を取得します
            row = cursor.fetchone()
            # 条件（row and row.get('code')）が成り立つか判定し、該当する場合の処理を実行します
            if row and row.get('code'):
                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute("DELETE FROM `user_coupons` WHERE UPPER(TRIM(`code`)) = UPPER(TRIM(%s)) AND `is_used` = 0;", (row['code'],))
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("DELETE FROM `admin_coupon_campaigns` WHERE `id` = %s;", (campaign_id,))
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "deleted_id": campaign_id}), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # エラー発生のため途中のMySQL変更をすべて取り消し（ロールバック）ます
        conn.rollback()
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 管理者クーポン削除エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==============================================================================
#  11.5 商品レビュー API (/api/reviews, /api/reviews/order, /api/reviews/submit)
# ==============================================================================
# ==========================================================================
# 【関数】ensure_reviews_table(conn)
# 【役割】商品レビューテーブル（product_reviews）と購入サイズ列の存在を保証する係
# 【具体的な処理内容】
#   ・テーブル未作成なら作成し、purchased_size カラムがなければ自動追加します
# ==========================================================================
def ensure_reviews_table(conn):
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果（False）を呼び出し元へ返却します
        return False
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS `product_reviews` (
                  `id` int(11) NOT NULL AUTO_INCREMENT,
                  `product_id` int(11) NOT NULL,
                  `user_id` int(11) NOT NULL,
                  `user_name` varchar(255) NOT NULL DEFAULT '会員',
                  `order_no` varchar(64) NOT NULL DEFAULT '',
                  `purchased_size` varchar(16) NOT NULL DEFAULT '',
                  `rating` tinyint(4) NOT NULL DEFAULT 5,
                  `title` varchar(255) NOT NULL,
                  `comment` text NOT NULL,
                  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
                  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uk_review_user_order_prod` (`user_id`, `order_no`, `product_id`),
                  KEY `idx_review_product` (`product_id`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            """)
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute("SHOW COLUMNS FROM `product_reviews` LIKE 'purchased_size';")
            # 条件（not cursor.fetchone()）が成り立つか判定し、該当する場合の処理を実行します
            if not cursor.fetchone():
                # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
                try:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute("ALTER TABLE `product_reviews` ADD COLUMN `purchased_size` varchar(16) NOT NULL DEFAULT '' AFTER `order_no`;")
                # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
                except Exception:
                    # 例外・条件時の処理なし（安全にスルー）を指定します
                    pass
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 処理結果（True）を呼び出し元へ返却します
        return True
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] レビューテーブル作成エラー: {e}")
        # 処理結果（False）を呼び出し元へ返却します
        return False


# ==========================================================================
# 【関数】_serialize_review_row(r)
# 【役割】MySQLのレビュー行データをフロントエンド向けJSON辞書へ整形する変換ヘルパー
# 【具体的な処理内容】
#   ・日付フォーマット・購入サイズ解決・数値変換を行って返却します
# ==========================================================================
def _serialize_review_row(r):
    # 変数・項目 created に最新の値を代入・更新します
    created = r.get('updated_at') or r.get('created_at')
    # 変数・項目 date_str に最新の値を代入・更新します
    date_str = created.strftime('%Y/%m/%d') if isinstance(created, datetime) else str(created or '')
    # 変数・項目 p_size に最新の値を代入・更新します
    p_size = str(r.get('resolved_purchased_size') or r.get('purchased_size') or '').strip().upper()
    # 処理結果（{）を呼び出し元へ返却します
    return {
        # レスポンス／設定辞書のキー「id」の値を設定します
        "id": int(r['id']),
        # レスポンス／設定辞書のキー「product_id」の値を設定します
        "product_id": int(r['product_id']),
        # レスポンス／設定辞書のキー「user_id」の値を設定します
        "user_id": int(r['user_id']),
        # レスポンス／設定辞書のキー「user_name」の値を設定します
        "user_name": r.get('user_name') or '会員',
        # レスポンス／設定辞書のキー「order_no」の値を設定します
        "order_no": r.get('order_no') or '',
        # レスポンス／設定辞書のキー「purchased_size」の値を設定します
        "purchased_size": p_size,
        # レスポンス／設定辞書のキー「rating」の値を設定します
        "rating": int(r.get('rating') or 5),
        # レスポンス／設定辞書のキー「title」の値を設定します
        "title": r.get('title') or '',
        # レスポンス／設定辞書のキー「comment」の値を設定します
        "comment": r.get('comment') or '',
        # レスポンス／設定辞書のキー「created_at」の値を設定します
        "created_at": date_str
    }


# ==========================================================================
# 【関数】api_get_product_reviews()
# 【役割】指定商品のレビュー一覧・星5評価平均・評価件数を返す取得API
# 【具体的な処理内容】
#   ・product_reviews を取得し、注文明細から購入サイズも自動補完して返します
# ==========================================================================
@app.route('/api/reviews', methods=['GET'])
def api_get_product_reviews():
    # 変数・項目 product_id に最新の値を代入・更新します
    product_id = parse_user_id(request.args.get('product_id'))
    # 条件（not product_id）が成り立つか判定し、該当する場合の処理を実行します
    if not product_id:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "有効な product_id を指定してください。"}), 400
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_reviews_table(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute(
                """
                SELECT r.*,
                       COALESCE(
                           NULLIF(r.`purchased_size`, ''),
                           (SELECT oi.`size`
                            FROM `orders` o
                            INNER JOIN `order_items` oi ON oi.`order_id` = o.`id`
                            WHERE o.`order_no` = r.`order_no` AND oi.`product_id` = r.`product_id`
                            LIMIT 1),
                           ''
                       ) AS `resolved_purchased_size`
                FROM `product_reviews` r
                WHERE r.`product_id` = %s
                ORDER BY r.`updated_at` DESC, r.`id` DESC;
                """,
                (product_id,)
            )
            # SQL検索で見つかった全レコードをリストとして受け取ります
            rows = cursor.fetchall() or []
        # 変数・項目 reviews に最新の値を代入・更新します
        reviews = [_serialize_review_row(r) for r in rows]
        # 変数・項目 cnt に最新の値を代入・更新します
        cnt = len(reviews)
        # 変数・項目 avg に最新の値を代入・更新します
        avg = round(sum(r['rating'] for r in reviews) / cnt, 1) if cnt > 0 else 0.0
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "success",
            # レスポンス／設定辞書のキー「product_id」の値を設定します
            "product_id": product_id,
            # レスポンス／設定辞書のキー「average_rating」の値を設定します
            "average_rating": avg,
            # レスポンス／設定辞書のキー「review_count」の値を設定します
            "review_count": cnt,
            # レスポンス／設定辞書のキー「reviews」の値を設定します
            "reviews": reviews
        # 後続処理に必要なデータ整形・API補助処理を実行します
        }), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] レビュー取得エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_get_order_reviews()
# 【役割】指定注文で本人が既に書いたレビューを再編集用に取得するAPI
# 【具体的な処理内容】
#   ・user_id と order_no に一致する既存レビュー配列を返します
# ==========================================================================
@app.route('/api/reviews/order', methods=['GET'])
def api_get_order_reviews():
    # 変数・項目 user_id に最新の値を代入・更新します
    user_id = parse_user_id(request.args.get('user_id'))
    # 変数・項目 order_no に最新の値を代入・更新します
    order_no = str(request.args.get('order_no') or '').strip()
    # 条件（not user_id or not order_no）が成り立つか判定し、該当する場合の処理を実行します
    if not user_id or not order_no:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "success", "order_no": order_no, "reviews": []}), 200
    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_reviews_table(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
            cursor.execute(
                """
                SELECT r.*,
                       COALESCE(
                           NULLIF(r.`purchased_size`, ''),
                           (SELECT oi.`size`
                            FROM `orders` o
                            INNER JOIN `order_items` oi ON oi.`order_id` = o.`id`
                            WHERE o.`order_no` = r.`order_no` AND oi.`product_id` = r.`product_id`
                            LIMIT 1),
                           ''
                       ) AS `resolved_purchased_size`
                FROM `product_reviews` r
                WHERE r.`user_id` = %s AND r.`order_no` = %s
                ORDER BY r.`id` ASC;
                """,
                (user_id, order_no)
            )
            # SQL検索で見つかった全レコードをリストとして受け取ります
            rows = cursor.fetchall() or []
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "success",
            # レスポンス／設定辞書のキー「order_no」の値を設定します
            "order_no": order_no,
            # レスポンス／設定辞書のキー「reviews」の値を設定します
            "reviews": [_serialize_review_row(r) for r in rows]
        # 後続処理に必要なデータ整形・API補助処理を実行します
        }), 200
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] 注文別レビュー取得エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】api_submit_reviews()
# 【役割】1回の注文で購入した複数商品のレビューをまとめてMySQLへ保存・更新するAPI
# 【具体的な処理内容】
#   ・星評価・身長体重・評価文・購入サイズを検証し、ON DUPLICATE KEY UPDATE で一括保存します
# ==========================================================================
@app.route('/api/reviews/submit', methods=['POST'])
def api_submit_reviews():
    # 変数・項目 req に最新の値を代入・更新します
    req = request.get_json(silent=True) or {}
    # 変数・項目 user_id に最新の値を代入・更新します
    user_id = parse_user_id(req.get('user_id'))
    # 変数・項目 user_name に最新の値を代入・更新します
    user_name = str(req.get('user_name') or '会員').strip()[:100] or '会員'
    # 変数・項目 order_no に最新の値を代入・更新します
    order_no = str(req.get('order_no') or '').strip()[:64]
    # 変数・項目 raw_reviews に最新の値を代入・更新します
    raw_reviews = req.get('reviews')

    # 条件（not user_id）が成り立つか判定し、該当する場合の処理を実行します
    if not user_id:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "レビュー投稿にはログインが必要です。"}), 400
    # 条件（not isinstance(raw_reviews, list) or len(raw_…）が成り立つか判定し、該当する場合の処理を実行します
    if not isinstance(raw_reviews, list) or len(raw_reviews) == 0:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "投稿するレビュー内容を入力してください。"}), 400

    # 変数・項目 valid_items に最新の値を代入・更新します
    valid_items = []
    # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
    for item in raw_reviews:
        # 条件（not isinstance(item, dict)）が成り立つか判定し、該当する場合の処理を実行します
        if not isinstance(item, dict):
            # この要素をスキップして次のループ反復へ進みます
            continue
        # 変数・項目 pid に最新の値を代入・更新します
        pid = parse_user_id(item.get('product_id'))
        # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
        try:
            # 変数・項目 rating に最新の値を代入・更新します
            rating = int(item.get('rating') or 0)
        # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
        except Exception:
            # 変数・項目 rating に最新の値を代入・更新します
            rating = 0
        # 変数・項目 title に最新の値を代入・更新します
        title = str(item.get('title') or '').strip()[:255]
        # 変数・項目 comment に最新の値を代入・更新します
        comment = str(item.get('comment') or '').strip()
        # 変数・項目 purchased_size に最新の値を代入・更新します
        purchased_size = str(item.get('purchased_size') or '').strip().upper()[:16]
        # 条件（not pid）が成り立つか判定し、該当する場合の処理を実行します
        if not pid:
            # この要素をスキップして次のループ反復へ進みます
            continue
        # 条件（rating < 1 or rating > 5）が成り立つか判定し、該当する場合の処理を実行します
        if rating < 1 or rating > 5:
            # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
            return jsonify({"status": "error", "message": "星評価は1〜5の範囲で選択してください。"}), 400
        # 条件（not title or not comment）が成り立つか判定し、該当する場合の処理を実行します
        if not title or not comment:
            # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
            return jsonify({"status": "error", "message": "身長・体重・評価文を入力してください。"}), 400
        # 後続処理に必要なデータ整形・API補助処理を実行します
        valid_items.append((pid, rating, title, comment, purchased_size))

    # 条件（not valid_items）が成り立つか判定し、該当する場合の処理を実行します
    if not valid_items:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "有効なレビューがありませんでした。"}), 400

    # 変数・項目 conn に最新の値を代入・更新します
    conn = get_db_connection()
    # 条件（not conn）が成り立つか判定し、該当する場合の処理を実行します
    if not conn:
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": "データベースに接続できませんでした。"}), 500
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_reviews_table(conn)
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 saved_pids に最新の値を代入・更新します
        saved_pids = []
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with conn.cursor() as cursor:
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for pid, rating, title, comment, purchased_size in valid_items:
                # 条件（not purchased_size and order_no）が成り立つか判定し、該当する場合の処理を実行します
                if not purchased_size and order_no:
                    # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                    cursor.execute(
                        """
                        SELECT oi.`size`
                        FROM `orders` o
                        INNER JOIN `order_items` oi ON oi.`order_id` = o.`id`
                        WHERE o.`order_no` = %s AND oi.`product_id` = %s
                        LIMIT 1;
                        """,
                        (order_no, pid)
                    )
                    # SQL検索結果の先頭1行レコード（無ければNone）を取得します
                    s_row = cursor.fetchone()
                    # 条件（s_row and s_row.get('size')）が成り立つか判定し、該当する場合の処理を実行します
                    if s_row and s_row.get('size'):
                        # 変数・項目 purchased_size に最新の値を代入・更新します
                        purchased_size = str(s_row['size']).strip().upper()[:16]

                # プレースホルダ(%s)を安全に使ってMySQLへSQLクエリを実行します
                cursor.execute(
                    """
                    INSERT INTO `product_reviews`
                    (`product_id`, `user_id`, `user_name`, `order_no`, `purchased_size`, `rating`, `title`, `comment`, `created_at`, `updated_at`)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW())
                    ON DUPLICATE KEY UPDATE
                      `user_name` = VALUES(`user_name`),
                      `purchased_size` = IF(VALUES(`purchased_size`) <> '', VALUES(`purchased_size`), `purchased_size`),
                      `rating` = VALUES(`rating`),
                      `title` = VALUES(`title`),
                      `comment` = VALUES(`comment`),
                      `updated_at` = NOW();
                    """,
                    (pid, user_id, user_name, order_no, purchased_size, rating, title, comment)
                )
                # 後続処理に必要なデータ整形・API補助処理を実行します
                saved_pids.append(pid)
        # ここまでのMySQLへの書き込み変更を確定保存（コミット）します
        conn.commit()
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({
            # レスポンス／設定辞書のキー「status」の値を設定します
            "status": "success",
            # レスポンス／設定辞書のキー「saved_count」の値を設定します
            "saved_count": len(saved_pids),
            # レスポンス／設定辞書のキー「product_ids」の値を設定します
            "product_ids": saved_pids
        # 後続処理に必要なデータ整形・API補助処理を実行します
        }), 201
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # エラー発生のため途中のMySQL変更をすべて取り消し（ロールバック）ます
        conn.rollback()
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] レビュー投稿エラー: {e}")
        # 処理結果のJSONデータとHTTPステータスコードをクライアントへ返却します
        return jsonify({"status": "error", "message": str(e)}), 500
    # 成功・エラーにかかわらず最後に必ず実行する後始末（接続クローズ等）を行います
    finally:
        # 使い終わったMySQL接続を閉じてリソースを解放します
        conn.close()


# ==========================================================================
# 【関数】serve_admin()
# 【役割】URLパス /admin に対して管理者サイト本体 admin.html を配信するルート関数
# 【具体的な処理内容】
#   ・プロジェクトルートから admin.html を読み取ってブラウザへ返却します
# ==========================================================================
@app.route('/admin')
def serve_admin():
    # 処理結果（send_from_directory(PROJECT_ROOT, 'admin.…）を呼び出し元へ返却します
    return send_from_directory(PROJECT_ROOT, 'admin.html')


# ==============================================================================
#  12. HTML / 静的ファイル配信ルート & Web サーバー起動メイン処理
# ==============================================================================
# URL パス「/」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/')
# トップアクセス('/')に対して SPA の本体 index.html ファイルを配信します
# ==========================================================================
# 【関数】serve_index()
# 【役割】トップURL / に対して顧客サイトSPA本体 index.html を配信するルート関数
# 【具体的な処理内容】
#   ・プロジェクトルートから index.html を読み取ってブラウザへ返却します
# ==========================================================================
def serve_index():
    # プロジェクトルートから index.html を読み取ってブラウザへ配信します
    return send_from_directory(PROJECT_ROOT, 'index.html')

# 外部公開時に機密ファイル（.env / pythonソース / Git管理情報 / 仮想環境）を絶対に静的配信しない保護リスト
_BLOCKED_STATIC_PREFIXES = ('.env', '.git', '.venv', 'python/', 'venv/', 'env/', '__pycache__/')

# URL パス「/<path:path>」（HTTP メソッド: GET）へのリクエストを下の関数へ割り当てます
@app.route('/<path:path>')
# CSS / JS / 商品画像などの静的ファイルを配信します
# ==========================================================================
# 【関数】serve_static(path)
# 【役割】CSS・JS・画像などの静的ファイルを機密保護付きで配信する汎用ルート関数
# 【具体的な処理内容】
#   ・.env や python/*.py 等の機密パスを404遮断し、許可ファイルへCORSヘッダを付けて配信します
# ==========================================================================
def serve_static(path):
    # 変数・項目 norm_path に最新の値を代入・更新します
    norm_path = str(path or '').replace('\\', '/').lstrip('/')
    # 変数・項目 lower_path に最新の値を代入・更新します
    lower_path = norm_path.lower()
    # 条件（(）が成り立つか判定し、該当する場合の処理を実行します
    if (
        # 変数・項目 lower_path に最新の値を代入・更新します
        lower_path == '.env'
        or any(lower_path.startswith(pref) for pref in _BLOCKED_STATIC_PREFIXES)
        or '/.env' in lower_path
        or lower_path.endswith('.py')
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ):
        # 不正・禁止パスへのアクセスに対してHTTPエラー応答を即返却します
        abort(404)
    # プロジェクトルートから静的ファイルを読み取ってブラウザへ配信します
    resp = make_response(send_from_directory(PROJECT_ROOT, norm_path))
    # クロスオリジン（CORS）からの画像読み込みやCanvas利用を許可するヘッダーを付与します
    resp.headers['Access-Control-Allow-Origin'] = '*'
    # 後続処理に必要なデータ整形・API補助処理を実行します
    resp.headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    # 後続処理に必要なデータ整形・API補助処理を実行します
    resp.headers['Access-Control-Allow-Headers'] = '*'
    # 処理結果（resp）を呼び出し元へ返却します
    return resp


# テーブル確認後に起動案内をコンソール表示し、指定ポートで Flask Webサーバーを立ち上げるメイン関数です
# ==========================================================================
# 【関数】main()
# 【役割】データベース初期化後にFlask Webサーバーを0.0.0.0で起動するメイン関数
# 【具体的な処理内容】
#   ・環境変数 PORT と FLASK_DEBUG を読み込み、接続先情報を表示して待ち受けを開始します
# ==========================================================================
def main():
    # 後続処理に必要なデータ整形・API補助処理を実行します
    ensure_account_tables()
    # 変数・項目 port に最新の値を代入・更新します
    port = int(os.environ.get('PORT', 8080))
    # 変数・項目 is_cloud に最新の値を代入・更新します
    is_cloud = any(os.environ.get(k) for k in ('RENDER', 'RAILWAY_ENVIRONMENT', 'FLY_APP_NAME', 'DYNO'))
    # 変数・項目 debug_env に最新の値を代入・更新します
    debug_env = os.environ.get('FLASK_DEBUG')
    # 条件（debug_env is None or debug_env == ''）が成り立つか判定し、該当する場合の処理を実行します
    if debug_env is None or debug_env == '':
        # 変数・項目 debug_mode に最新の値を代入・更新します
        debug_mode = not is_cloud
    # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
    else:
        # 変数・項目 debug_mode に最新の値を代入・更新します
        debug_mode = str(debug_env).strip().lower() in ('1', 'true', 'yes', 'on')

    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("=" * 70)
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("【MANEKIN FASHION バックエンドAPIサーバー (Python + MySQL) 起動中】")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print(f"URL: http://0.0.0.0:{port}")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print(f"接続先MySQL: {get_db_display_summary()}")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("API一覧:")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・ヘルスチェック       : GET  /api/health")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・注文作成 / 確定      : POST /api/orders (MySQLに書き込み)")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・購入履歴一覧        : GET  /api/orders (MySQLから取得)")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・カート管理          : GET/DELETE /api/cart/<user_id> , POST /api/cart/sync")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・スタジオ状態管理    : GET /api/studio-state/<user_id> , POST /api/studio-state/save")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・会員登録 / ログイン  : POST /api/auth/register , POST /api/auth/login , GET /api/auth/me , POST /api/auth/logout")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・マイクローゼット    : GET /api/closet/<user_id> , POST /api/closet/add , DELETE /api/closet/delete/<item_uid>")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("  ・管理者ストア連携    : GET /api/admin/store-config , POST /api/admin/products , GET /api/images/custom/<file>")
    # 実行状況や診断ログをサーバーコンソールへ出力します
    print("=" * 70)
    # 後続処理に必要なデータ整形・API補助処理を実行します
    app.run(
        # 変数・項目 host に最新の値を代入・更新します
        host='0.0.0.0',
        # 変数・項目 port に最新の値を代入・更新します
        port=port,
        # 変数・項目 debug に最新の値を代入・更新します
        debug=debug_mode,
        # 変数・項目 use_reloader に最新の値を代入・更新します
        use_reloader=False
    )

# このファイルが他のコードから import されず、「python app.py」等で直接起動されたときだけ実行します
if __name__ == '__main__':
    # 上で定義したサーバー起動メイン関数 main() を実行します
    # 【関数呼出】main()：テーブル初期化後にポート8080でFlaskサーバーを起動する
    main()
