# ==============================================================================
#  MySQL データベース初期化・初期商品画像マッピング更新スクリプト (setup_db.py)
#  manekin_db の作成確認と、products テーブルの商品画像パスを登録します
#  ※商品ごとのカラーバリエーションは廃止されたため、PRODUCT_IMAGE_MAPPING は不要となりました
# ==============================================================================

# Python のシステム機能を提供する標準ライブラリ sys を読み込みます
import sys
# OS のパス・環境操作を行う標準ライブラリ os を読み込みます
import os
# Python から MySQL へ接続して SQL を実行するための pymysql を読み込みます
import pymysql
# 環境変数 / .env から共通DB接続設定を読み込むモジュールを利用します
from db_config import get_db_config

# データベース作成前でも接続できるよう、database 名を指定しない初期接続設定を取得します
DB_CONFIG = get_db_config(include_database=False, use_dict_cursor=False)

# 作成および操作対象にするデータベース名（環境変数 DB_NAME / MYSQLDATABASE、既定 'manekin_db'）
DB_NAME = get_db_config(include_database=True, use_dict_cursor=False).get('database', 'manekin_db')


# データベース作成と商品代表画像の更新を実行する関数 setup_database() を定義します
# ==========================================================================
# 【関数】setup_database()
# 【役割】manekin_db の作成確認・初期画像パス更新・不足カラム追加を実行する初期化関数
# 【具体的な処理内容】
#   ・環境変数のMySQLへ接続し、初期データや不足カラムを整えて確定保存します
# ==========================================================================
def setup_database():
    # 開始メッセージ上部の区切り線を表示します
    print("=" * 60)
    # データベース更新処理の開始メッセージを画面に表示します
    print("MANEKIN FASHION - データベース初期化・画像パス更新を開始します...")
    # 開始メッセージ下部の区切り線を表示します
    print("=" * 60)

    # MySQL 接続や SQL 実行の失敗に備えて try ブロックを開始します
    try:
        # DB_CONFIG の設定を使って MySQL サーバーへ接続します
        conn = pymysql.connect(**DB_CONFIG)
        # SQL クエリを送るためのカーソルオブジェクトを作成します
        cursor = conn.cursor()

        # manekin_db が未作成なら utf8mb4 文字コード設定付きで新しくデータベースを作成します
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        # 以降の SQL 命令を実行する対象データベースを manekin_db に切り替えます
        cursor.execute(f"USE `{DB_NAME}`;")

        # 各商品カードに最初に表示される代表画像パス (商品ID, 画像パス) の一覧を用意します
        main_images = [
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (1, 'assets/images/men/オーバードレープダブルトレンチコート.png'),
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (2, 'assets/images/men/リラックスダブルブレストテーラードジャケット.png'),
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (3, 'assets/images/men/シングルブレストフェイクレザージャケット.png'),
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (4, 'assets/images/men/バッファローチェックボアジップジャケット.png'),
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (5, 'assets/images/men/アーバングレイジップフーディ.png'),
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (6, 'assets/images/men/チャコールブークニット.png'),
            # 後続処理に必要なデータ整形・API補助処理を実行します
            (7, 'assets/images/men/スカイオックスフォードシャツ.png'),
        ]
        # 代表画像リストを 1 件ずつ順番に取り出しながらループ処理します
        for pid, img in main_images:
            # プレースホルダ %s を安全に使って products テーブルの代表画像列を更新します
            cursor.execute("UPDATE `products` SET `image` = %s WHERE `id` = %s;", (img, pid))

        # 旧データ仕様で残っていた不要な商品（ID=8）があれば削除します
        cursor.execute("DELETE FROM `products` WHERE `id` = 8;")

        # カラーバリエーションは廃止されたため、古い product_variants テーブルがあれば削除します
        cursor.execute("DROP TABLE IF EXISTS `product_variants`;")

        # 会員別所持クーポン管理テーブル `user_coupons` を作成します（使用したら消滅）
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

        # orders テーブルに customer_name / coupon_code / coupon_discount カラムを追加します
        # orders テーブルに customer_name カラムが存在するか確認します
        cursor.execute("SHOW COLUMNS FROM `orders` LIKE 'customer_name';")
        # まだカラムが存在しない場合に追加処理を行います
        if not cursor.fetchone():
            # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
            try:
                # 注文者のお名前を保存する customer_name 列を追加します
                cursor.execute("ALTER TABLE `orders` ADD COLUMN `customer_name` varchar(255) DEFAULT NULL AFTER `user_id`;")
            # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
            except Exception:
                # 例外・条件時の処理なし（安全にスルー）を指定します
                pass

        # orders テーブルに coupon_code カラムが存在するか確認します
        cursor.execute("SHOW COLUMNS FROM `orders` LIKE 'coupon_code';")
        # まだカラムが存在しない場合に追加処理を行います
        if not cursor.fetchone():
            # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
            try:
                # 使用されたクーポンコードを保存する coupon_code 列を追加します
                cursor.execute("ALTER TABLE `orders` ADD COLUMN `coupon_code` varchar(50) DEFAULT NULL AFTER `earned_points`;")
            # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
            except Exception:
                # 例外・条件時の処理なし（安全にスルー）を指定します
                pass

        # orders テーブルに coupon_discount カラムが存在するか確認します
        cursor.execute("SHOW COLUMNS FROM `orders` LIKE 'coupon_discount';")
        # まだカラムが存在しない場合に追加処理を行います
        if not cursor.fetchone():
            # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
            try:
                # クーポンによる割引額（円）を保存する coupon_discount 列を追加します
                cursor.execute("ALTER TABLE `orders` ADD COLUMN `coupon_discount` int(11) NOT NULL DEFAULT 0 AFTER `coupon_code`;")
            # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
            except Exception:
                # 例外・条件時の処理なし（安全にスルー）を指定します
                pass

        # favorites テーブルにお気に入り登録時の選択サイズ（XS〜XL）を保存する size カラムを追加します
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

        # UPDATE / DELETE の変更をすべてデータベースへ保存確定（commit）します
        conn.commit()
        # 使い終わったカーソルを閉じます
        cursor.close()
        # MySQL サーバーとの接続を閉じます
        conn.close()

        # 画像マッピングの更新が正常完了したことを画面に表示します
        print("[+] MySQLの代表画像ファイルパス更新完了！（カラーバリエーションは廃止・整理済）")
        # 処理成功を表す True を呼び出し元へ返します
        return True

    # 途中で例外エラーが発生した場合の処理を受け持ちます
    except Exception as e:
        # エラー内容を画面に表示します
        print(f"[!] エラー: {e}")
        # 処理失敗を表す False を返します
        return False


# コマンドプロンプト等から「python setup_db.py」で直接起動された場合だけ実行します
if __name__ == '__main__':
    # setup_database() を呼び出して更新を実行します
    # 【関数呼出】setup_database()：manekin_dbの作成確認・代表画像パス更新・必要テーブルとカラムを整備する
    setup_database()
