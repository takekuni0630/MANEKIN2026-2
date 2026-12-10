# ==============================================================================
#  MANEKIN FASHION - 共通データベース接続設定モジュール (python/db_config.py)
#  ・ローカル開発（XAMPP MySQL）とクラウドDB（TiDB Cloud / Railway / Aiven / RDS 等）を
#    コード変更なし・環境変数（またはプロジェクト直下の .env）だけで切り替え可能にします。
# ==============================================================================

import os
import ssl
from urllib.parse import urlparse, unquote
from pymysql.cursors import DictCursor

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_dotenv_file(env_path=None):
    """プロジェクト直下の .env を安全に読み込みます（既存OS環境変数を優先）"""
    target = env_path or os.path.join(PROJECT_ROOT, '.env')
    if not os.path.isfile(target):
        return False
    try:
        # python-dotenv が入っていれば優先使用
        from dotenv import load_dotenv
        load_dotenv(target, override=False)
        return True
    except Exception:
        pass

    # python-dotenv 未導入環境でもそのまま動く軽量パーサー
    try:
        with open(target, 'r', encoding='utf-8') as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                key, val = line.split('=', 1)
                key = key.strip()
                val = val.strip()
                if len(val) >= 2 and ((val[0] == '"' and val[-1] == '"') or (val[0] == "'" and val[-1] == "'")):
                    val = val[1:-1]
                if key and key not in os.environ:
                    os.environ[key] = val
        return True
    except Exception as e:
        print(f"[!] .env 読み込み警告: {e}")
        return False


# モジュール読込時に自動で .env をロード
load_dotenv_file()


def _parse_bool_env(name, default=False):
    val = os.environ.get(name)
    if val is None or val == '':
        return default
    return str(val).strip().lower() in ('1', 'true', 'yes', 'on')


def get_db_config(include_database=True, use_dict_cursor=True):
    """
    環境変数から PyMySQL 用の接続辞書を構築します。
    優先順位:
      1. DATABASE_URL / MYSQL_URL (例: mysql://user:pass@host:4000/manekin_db?ssl=true)
      2. 個別環境変数 DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME
         (Railway標準の MYSQLHOST / MYSQLPORT / MYSQLUSER / MYSQLPASSWORD / MYSQLDATABASE も自動認識)
      3. 未設定時はローカル XAMPP MySQL の既定値 (127.0.0.1:3306 / root / '' / manekin_db)
    """
    url_raw = (os.environ.get('DATABASE_URL') or os.environ.get('MYSQL_URL') or '').strip()

    host = os.environ.get('DB_HOST') or os.environ.get('MYSQLHOST') or '127.0.0.1'
    port_str = os.environ.get('DB_PORT') or os.environ.get('MYSQLPORT') or '3306'
    user = os.environ.get('DB_USER') or os.environ.get('MYSQLUSER') or 'root'
    password = os.environ.get('DB_PASSWORD')
    if password is None:
        password = os.environ.get('MYSQLPASSWORD', '')
    database = os.environ.get('DB_NAME') or os.environ.get('MYSQLDATABASE') or 'manekin_db'
    use_ssl = _parse_bool_env('DB_SSL', default=False)
    ssl_ca = (os.environ.get('DB_SSL_CA') or '').strip()

    if url_raw and '://' in url_raw:
        parsed = urlparse(url_raw)
        if parsed.hostname:
            host = parsed.hostname
        if parsed.port:
            port_str = str(parsed.port)
        if parsed.username is not None:
            user = unquote(parsed.username)
        if parsed.password is not None:
            password = unquote(parsed.password)
        if parsed.path and parsed.path.strip('/'):
            database = parsed.path.strip('/')
        if 'ssl' in (parsed.query or '').lower():
            use_ssl = True

    try:
        port = int(port_str)
    except (TypeError, ValueError):
        port = 3306

    # TiDB Cloud / Aiven / PlanetScale 等のクラウドMySQLホストは自動でSSLを有効化
    cloud_ssl_hosts = ('tidbcloud.com', 'aivencloud.com', 'psdb.cloud', 'rds.amazonaws.com', 'azure.com')
    if any(host.lower().endswith(suffix) for suffix in cloud_ssl_hosts):
        use_ssl = True

    cfg = {
        'host': host,
        'port': port,
        'user': user,
        'password': password,
        'charset': 'utf8mb4',
        'connect_timeout': int(os.environ.get('DB_CONNECT_TIMEOUT', '10')),
        'autocommit': False,
    }
    if include_database and database:
        cfg['database'] = database
    if use_dict_cursor:
        cfg['cursorclass'] = DictCursor

    if use_ssl:
        if ssl_ca and os.path.isfile(ssl_ca):
            cfg['ssl'] = {'ca': ssl_ca}
        else:
            # クラウドMySQL向けデフォルトTLS（システム信頼CAを使用）
            ssl_ctx = ssl.create_default_context()
            if _parse_bool_env('DB_SSL_VERIFY', default=True):
                ssl_ctx.check_hostname = True
                ssl_ctx.verify_mode = ssl.CERT_REQUIRED
            else:
                ssl_ctx.check_hostname = False
                ssl_ctx.verify_mode = ssl.CERT_NONE
            cfg['ssl'] = ssl_ctx

    return cfg


def get_db_display_summary():
    """起動ログ表示用（パスワードを含まない安全な接続先サマリー）"""
    cfg = get_db_config(include_database=True, use_dict_cursor=False)
    ssl_label = 'SSL:ON' if cfg.get('ssl') else 'SSL:OFF'
    return f"{cfg.get('database')} ({cfg.get('host')}:{cfg.get('port')} / {ssl_label})"
