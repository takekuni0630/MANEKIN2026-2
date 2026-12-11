// ==========================================================================
//  MANEKIN FASHION - フロントエンド環境接続設定 (js/config.js)
//  ・ローカル開発（XAMPP / localhost:8080）と外部クラウド公開（Render / Railway /
//    VPS / GitHub Pages＋外部API）のAPI接続先を1か所で統一管理します。
// ==========================================================================

(function (global) {
    // 定数 defaultConfig を用意し、算出結果や参照値をセットします
    const defaultConfig = {
        /**
         * バックエンド Flask API のベース URL（末尾スラッシュなし）
         * - 空文字 ''（既定）: 自動判定
         *     * Flask が HTML と API を同一ドメインで配信している場合（Render / Railway / VPS / :8080）→ 同一オリジン ''
         *     * XAMPP（Apache ポート80等）から開いている場合 → http://<現在のホスト名>:8080
         * - 別ドメイン構成（例: フロントを GitHub Pages、API を Render に置く場合）:
         *     * 'https://your-manekin-api.onrender.com' のように指定してください
         */
        API_BASE_URL: ''
    };

    // global.MANEKIN_CONFIG の値を最新状態へ更新します
    global.MANEKIN_CONFIG = Object.assign({}, defaultConfig, global.MANEKIN_CONFIG || {});

    /**
     * 現在環境に応じたバックエンド API のベース URL を返します。
     */
    // ==========================================================================
    // 【関数】getManekinApiBaseUrl()
    // 【役割】現在アクセス中のURLや設定からAPIサーバーのベースURLを返す案内係
    // 【具体的な処理内容】
    //   ・MANEKIN_CONFIG.API_BASE_URL や現在のポート・プロトコルを判定し、通信先URLを返します
    // ==========================================================================
    global.getManekinApiBaseUrl = function getManekinApiBaseUrl() {
        // 定数 configured を用意し、算出結果や参照値をセットします
        const configured = (global.MANEKIN_CONFIG && typeof global.MANEKIN_CONFIG.API_BASE_URL === 'string')
            ? global.MANEKIN_CONFIG.API_BASE_URL.trim().replace(/\/+$/, '')
            : '';
        // 条件（configured）を満たすか判定し、該当する場合の処理を実行します
        if (configured) {
            // 処理結果（configured;）を呼び出し元へ返却します
            return configured;
        }
        // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
        try {
            // 定数 loc を用意し、算出結果や参照値をセットします
            const loc = global.location;
            // 条件（loc && loc.protocol !== 'file:' && (loc.port …）を満たすか判定し、該当する場合の処理を実行します
            if (loc && loc.protocol !== 'file:' && (loc.port === '8080' || loc.protocol === 'https:' || global.__MANEKIN_API_ORIGIN__ === 'self')) {
                // 処理結果（'';）を呼び出し元へ返却します
                return '';
            }
            // 定数 host を用意し、算出結果や参照値をセットします
            const host = (loc && loc.protocol !== 'file:' && loc.hostname) ? loc.hostname : '127.0.0.1';
            // 処理結果（`http://${host}:8080`;）を呼び出し元へ返却します
            return `http://${host}:8080`;
        // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
        } catch (_) {
            // 処理結果（'http://127.0.0.1:8080';）を呼び出し元へ返却します
            return 'http://127.0.0.1:8080';
        }
    };

    /**
     * 外部APIサーバー（明示的な API_BASE_URL）が設定されているかを返します。
     */
    // ==========================================================================
    // 【関数】hasExplicitManekinApiBaseUrl()
    // 【役割】外部APIサーバーURLが明示指定されているかを判定する確認係
    // 【具体的な処理内容】
    //   ・MANEKIN_CONFIG.API_BASE_URL に空以外のURLが入っている場合に true を返します
    // ==========================================================================
    global.hasExplicitManekinApiBaseUrl = function hasExplicitManekinApiBaseUrl() {
        // 処理結果（!!(global.MANEKIN_CONFIG && typeof global…）を呼び出し元へ返却します
        return !!(global.MANEKIN_CONFIG && typeof global.MANEKIN_CONFIG.API_BASE_URL === 'string' && global.MANEKIN_CONFIG.API_BASE_URL.trim());
    };

    /**
     * DB配信画像（api/images/custom/...）等を、XAMPP経由・別ドメイン経由でも正しく表示できるURLに解決します。
     */
    // ==========================================================================
    // 【関数】resolveManekinMediaUrl(rawUrl)
    // 【役割】商品画像パスを現在の環境で表示できる完全URLへ解決する変換係
    // 【具体的な処理内容】
    //   ・api/images/custom/... のようなDB配信画像パスにAPIベースURLを付与して返します
    // ==========================================================================
    global.resolveManekinMediaUrl = function resolveManekinMediaUrl(rawUrl) {
        // 条件（!rawUrl || typeof rawUrl !== 'string'）を満たすか判定し、該当する場合の処理を実行します
        if (!rawUrl || typeof rawUrl !== 'string') return '';
        // 定数 trimmed を用意し、算出結果や参照値をセットします
        const trimmed = rawUrl.trim();
        // 条件（!trimmed）を満たすか判定し、該当する場合の処理を実行します
        if (!trimmed) return '';
        // 条件（/^(data:|blob:|https?:\/\/)/i.test(trimmed)）を満たすか判定し、該当する場合の処理を実行します
        if (/^(data:|blob:|https?:\/\/)/i.test(trimmed)) {
            // 処理結果（trimmed;）を呼び出し元へ返却します
            return trimmed;
        }
        // 条件（trimmed.startsWith('api/') || trimmed.startsW…）を満たすか判定し、該当する場合の処理を実行します
        if (trimmed.startsWith('api/') || trimmed.startsWith('/api/')) {
            // 定数 base を用意し、算出結果や参照値をセットします
            const base = global.getManekinApiBaseUrl();
            // 定数 path を用意し、算出結果や参照値をセットします
            const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
            // 処理結果（base ? `${base}${path}` : path;）を呼び出し元へ返却します
            return base ? `${base}${path}` : path;
        }
        // 処理結果（trimmed;）を呼び出し元へ返却します
        return trimmed;
    };
// 後続処理に必要なデータ整形・状態更新を実行します
})(typeof window !== 'undefined' ? window : globalThis);
