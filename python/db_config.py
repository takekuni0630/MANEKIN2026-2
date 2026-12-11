# ==============================================================================
#  MANEKIN FASHION - 共通データベース接続設定モジュール (python/db_config.py)
#  ・ローカル開発（XAMPP MySQL）とクラウドDB（TiDB Cloud / Railway / Aiven / RDS 等）を
#    コード変更なし・環境変数（またはプロジェクト直下の .env）だけで切り替え可能にします。
# ==============================================================================

import os
# 必要なモジュール（ssl）を読み込みます
import ssl
# 外部・標準モジュールから必要な機能（from urllib.parse import urlparse, unquote）を読み込みます
from urllib.parse import urlparse, unquote
# 外部・標準モジュールから必要な機能（from pymysql.cursors import DictCursor）を読み込みます
from pymysql.cursors import DictCursor

# 変数・項目 PROJECT_ROOT に最新の値を代入・更新します
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# ==========================================================================
# 【関数】load_dotenv_file(env_path=None)
# 【役割】プロジェクト直下の .env ファイルから環境変数を安全に読み込む係
# 【具体的な処理内容】
#   ・python-dotenv または軽量パーサーで .env を解析し、未設定の環境変数だけを展開します
# ==========================================================================
def load_dotenv_file(env_path=None):
    """プロジェクト直下の .env を安全に読み込みます（既存OS環境変数を優先）"""
    # 変数・項目 target に最新の値を代入・更新します
    target = env_path or os.path.join(PROJECT_ROOT, '.env')
    # 条件（not os.path.isfile(target)）が成り立つか判定し、該当する場合の処理を実行します
    if not os.path.isfile(target):
        # 処理結果（False）を呼び出し元へ返却します
        return False
    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # python-dotenv が入っていれば優先使用
        from dotenv import load_dotenv
        # 後続処理に必要なデータ整形・API補助処理を実行します
        load_dotenv(target, override=False)
        # 処理結果（True）を呼び出し元へ返却します
        return True
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception:
        # 例外・条件時の処理なし（安全にスルー）を指定します
        pass

    # python-dotenv 未導入環境でもそのまま動く軽量パーサー
    try:
        # リソース（DBカーソルやファイル等）を安全に自動クローズするwithブロックを開始します
        with open(target, 'r', encoding='utf-8') as f:
            # リストや検索結果の各要素を1件ずつ順番に取り出して繰り返し処理します
            for raw_line in f:
                # 変数・項目 line に最新の値を代入・更新します
                line = raw_line.strip()
                # 条件（not line or line.startswith('#') or '=' not i…）が成り立つか判定し、該当する場合の処理を実行します
                if not line or line.startswith('#') or '=' not in line:
                    # この要素をスキップして次のループ反復へ進みます
                    continue
                # 後続処理に必要なデータ整形・API補助処理を実行します
                key, val = line.split('=', 1)
                # 変数・項目 key に最新の値を代入・更新します
                key = key.strip()
                # 変数・項目 val に最新の値を代入・更新します
                val = val.strip()
                # 条件（len(val) >= 2 and ((val[0] == '"' and val[-1]…）が成り立つか判定し、該当する場合の処理を実行します
                if len(val) >= 2 and ((val[0] == '"' and val[-1] == '"') or (val[0] == "'" and val[-1] == "'")):
                    # 変数・項目 val に最新の値を代入・更新します
                    val = val[1:-1]
                # 条件（key and key not in os.environ）が成り立つか判定し、該当する場合の処理を実行します
                if key and key not in os.environ:
                    # 変数・項目 os.environ[key] に最新の値を代入・更新します
                    os.environ[key] = val
        # 処理結果（True）を呼び出し元へ返却します
        return True
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except Exception as e:
        # 実行状況や診断ログをサーバーコンソールへ出力します
        print(f"[!] .env 読み込み警告: {e}")
        # 処理結果（False）を呼び出し元へ返却します
        return False


# モジュール読込時に自動で .env をロード
load_dotenv_file()


# ==========================================================================
# 【関数】_parse_bool_env(name, default=False)
# 【役割】環境変数の文字列（true/false/1/0等）を真偽値(bool)へ変換するヘルパー
# 【具体的な処理内容】
#   ・指定キーの環境変数を小文字判定し、未設定時は既定値(default)を返します
# ==========================================================================
def _parse_bool_env(name, default=False):
    # 変数・項目 val に最新の値を代入・更新します
    val = os.environ.get(name)
    # 条件（val is None or val == ''）が成り立つか判定し、該当する場合の処理を実行します
    if val is None or val == '':
        # 処理結果（default）を呼び出し元へ返却します
        return default
    # 処理結果（str(val).strip().lower() in ('1', 'true',…）を呼び出し元へ返却します
    return str(val).strip().lower() in ('1', 'true', 'yes', 'on')


# ==========================================================================
# 【関数】get_db_config(include_database=True, use_dict_cursor=True)
# 【役割】環境変数から PyMySQL 用の接続設定辞書を構築する共通設定係
# 【具体的な処理内容】
#   ・DATABASE_URL / DB_* / MYSQL* を優先順位で読み取り、クラウドDB向けSSL設定も自動付与します
# ==========================================================================
def get_db_config(include_database=True, use_dict_cursor=True):
    """
    環境変数から PyMySQL 用の接続辞書を構築します。
    優先順位:
      1. DATABASE_URL / MYSQL_URL (例: mysql://user:pass@host:4000/manekin_db?ssl=true)
      2. 個別環境変数 DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME
         (Railway標準の MYSQLHOST / MYSQLPORT / MYSQLUSER / MYSQLPASSWORD / MYSQLDATABASE も自動認識)
      3. 未設定時はローカル XAMPP MySQL の既定値 (127.0.0.1:3306 / root / '' / manekin_db)
    """
    # 変数・項目 url_raw に最新の値を代入・更新します
    url_raw = (os.environ.get('DATABASE_URL') or os.environ.get('MYSQL_URL') or '').strip()

    # 変数・項目 host に最新の値を代入・更新します
    host = os.environ.get('DB_HOST') or os.environ.get('MYSQLHOST') or '127.0.0.1'
    # 変数・項目 port_str に最新の値を代入・更新します
    port_str = os.environ.get('DB_PORT') or os.environ.get('MYSQLPORT') or '3306'
    # 変数・項目 user に最新の値を代入・更新します
    user = os.environ.get('DB_USER') or os.environ.get('MYSQLUSER') or 'root'
    # 変数・項目 password に最新の値を代入・更新します
    password = os.environ.get('DB_PASSWORD')
    # 条件（password is None）が成り立つか判定し、該当する場合の処理を実行します
    if password is None:
        # 変数・項目 password に最新の値を代入・更新します
        password = os.environ.get('MYSQLPASSWORD', '')
    # 変数・項目 database に最新の値を代入・更新します
    database = os.environ.get('DB_NAME') or os.environ.get('MYSQLDATABASE') or 'manekin_db'
    # 変数・項目 use_ssl に最新の値を代入・更新します
    use_ssl = _parse_bool_env('DB_SSL', default=False)
    # 変数・項目 ssl_ca に最新の値を代入・更新します
    ssl_ca = (os.environ.get('DB_SSL_CA') or '').strip()

    # 条件（url_raw and '://' in url_raw）が成り立つか判定し、該当する場合の処理を実行します
    if url_raw and '://' in url_raw:
        # 変数・項目 parsed に最新の値を代入・更新します
        parsed = urlparse(url_raw)
        # 条件（parsed.hostname）が成り立つか判定し、該当する場合の処理を実行します
        if parsed.hostname:
            # 変数・項目 host に最新の値を代入・更新します
            host = parsed.hostname
        # 条件（parsed.port）が成り立つか判定し、該当する場合の処理を実行します
        if parsed.port:
            # 変数・項目 port_str に最新の値を代入・更新します
            port_str = str(parsed.port)
        # 条件（parsed.username is not None）が成り立つか判定し、該当する場合の処理を実行します
        if parsed.username is not None:
            # 変数・項目 user に最新の値を代入・更新します
            user = unquote(parsed.username)
        # 条件（parsed.password is not None）が成り立つか判定し、該当する場合の処理を実行します
        if parsed.password is not None:
            # 変数・項目 password に最新の値を代入・更新します
            password = unquote(parsed.password)
        # 条件（parsed.path and parsed.path.strip('/')）が成り立つか判定し、該当する場合の処理を実行します
        if parsed.path and parsed.path.strip('/'):
            # 変数・項目 database に最新の値を代入・更新します
            database = parsed.path.strip('/')
        # 条件（'ssl' in (parsed.query or '').lower()）が成り立つか判定し、該当する場合の処理を実行します
        if 'ssl' in (parsed.query or '').lower():
            # 変数・項目 use_ssl に最新の値を代入・更新します
            use_ssl = True

    # DB接続やSQL実行時の例外エラーを捕捉する監視ブロックを開始します
    try:
        # 変数・項目 port に最新の値を代入・更新します
        port = int(port_str)
    # tryブロック内で発生した例外を受け止め、安全にエラー応答またはフォールバックします
    except (TypeError, ValueError):
        # 変数・項目 port に最新の値を代入・更新します
        port = 3306

    # TiDB Cloud / Aiven / PlanetScale 等のクラウドMySQLホストは自動でSSLを有効化
    cloud_ssl_hosts = ('tidbcloud.com', 'aivencloud.com', 'psdb.cloud', 'rds.amazonaws.com', 'azure.com')
    # 条件（any(host.lower().endswith(suffix) for suffix …）が成り立つか判定し、該当する場合の処理を実行します
    if any(host.lower().endswith(suffix) for suffix in cloud_ssl_hosts):
        # 変数・項目 use_ssl に最新の値を代入・更新します
        use_ssl = True

    # 変数・項目 cfg に最新の値を代入・更新します
    cfg = {
        # レスポンス／設定辞書のキー「host」の値を設定します
        'host': host,
        # レスポンス／設定辞書のキー「port」の値を設定します
        'port': port,
        # レスポンス／設定辞書のキー「user」の値を設定します
        'user': user,
        # レスポンス／設定辞書のキー「password」の値を設定します
        'password': password,
        # レスポンス／設定辞書のキー「charset」の値を設定します
        'charset': 'utf8mb4',
        # レスポンス／設定辞書のキー「connect_timeout」の値を設定します
        'connect_timeout': int(os.environ.get('DB_CONNECT_TIMEOUT', '10')),
        # レスポンス／設定辞書のキー「autocommit」の値を設定します
        'autocommit': False,
    }
    # 条件（include_database and database）が成り立つか判定し、該当する場合の処理を実行します
    if include_database and database:
        # 変数・項目 cfg['database'] に最新の値を代入・更新します
        cfg['database'] = database
    # 条件（use_dict_cursor）が成り立つか判定し、該当する場合の処理を実行します
    if use_dict_cursor:
        # 変数・項目 cfg['cursorclass'] に最新の値を代入・更新します
        cfg['cursorclass'] = DictCursor

    # 条件（use_ssl）が成り立つか判定し、該当する場合の処理を実行します
    if use_ssl:
        # 条件（ssl_ca and os.path.isfile(ssl_ca)）が成り立つか判定し、該当する場合の処理を実行します
        if ssl_ca and os.path.isfile(ssl_ca):
            # 変数・項目 cfg['ssl'] に最新の値を代入・更新します
            cfg['ssl'] = {'ca': ssl_ca}
        # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
        else:
            # クラウドMySQL向けデフォルトTLS（システム信頼CAを使用）
            ssl_ctx = ssl.create_default_context()
            # 条件（_parse_bool_env('DB_SSL_VERIFY', default=True)）が成り立つか判定し、該当する場合の処理を実行します
            if _parse_bool_env('DB_SSL_VERIFY', default=True):
                # 変数・項目 ssl_ctx.check_hostname に最新の値を代入・更新します
                ssl_ctx.check_hostname = True
                # 変数・項目 ssl_ctx.verify_mode に最新の値を代入・更新します
                ssl_ctx.verify_mode = ssl.CERT_REQUIRED
            # 上記のどの条件にも当てはまらなかった場合の分岐処理を実行します
            else:
                # 変数・項目 ssl_ctx.check_hostname に最新の値を代入・更新します
                ssl_ctx.check_hostname = False
                # 変数・項目 ssl_ctx.verify_mode に最新の値を代入・更新します
                ssl_ctx.verify_mode = ssl.CERT_NONE
            # 変数・項目 cfg['ssl'] に最新の値を代入・更新します
            cfg['ssl'] = ssl_ctx

    # 処理結果（cfg）を呼び出し元へ返却します
    return cfg


# ==========================================================================
# 【関数】get_db_display_summary()
# 【役割】起動ログやヘルスチェック用にパスワード抜きの接続先サマリー文字列を作る係
# 【具体的な処理内容】
#   ・データベース名・ホスト・ポート・SSL有効/無効だけを安全な書式で返します
# ==========================================================================
def get_db_display_summary():
    """起動ログ表示用（パスワードを含まない安全な接続先サマリー）"""
    # 変数・項目 cfg に最新の値を代入・更新します
    cfg = get_db_config(include_database=True, use_dict_cursor=False)
    # 変数・項目 ssl_label に最新の値を代入・更新します
    ssl_label = 'SSL:ON' if cfg.get('ssl') else 'SSL:OFF'
    # 処理結果（f"{cfg.get('database')} ({cfg.get('host')…）を呼び出し元へ返却します
    return f"{cfg.get('database')} ({cfg.get('host')}:{cfg.get('port')} / {ssl_label})"
