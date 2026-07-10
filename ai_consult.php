<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI法令相談 | コンプライアンス支援</title>
  <link rel="stylesheet" href="style.css">
  <style>
    .consult-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 20px;
    }
    textarea#situation {
      width: 100%;
      height: 120px;
      padding: 12px 14px;
      font-size: 14px;
      border: 1px solid var(--border);
      border-radius: 8px;
      outline: none;
      font-family: inherit;
      resize: vertical;
      line-height: 1.7;
    }
    textarea#situation:focus {
      border-color: var(--accent);
    }
    .source-checks {
      margin: 14px 0;
      font-size: 13px;
      color: var(--text-sub);
    }
    .source-checks label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-right: 20px;
      margin-bottom: 6px;
      cursor: pointer;
      color: var(--text);
    }
    .hint-chips {
      margin: 10px 0 16px;
      font-size: 13px;
      color: var(--text-sub);
    }
    .result-area {
      display: none;
    }
    .result-area.visible {
      display: block;
    }
    .risk-badge {
      display: inline-block;
      padding: 4px 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 16px;
    }
    .risk-high   { background: #fdecea; color: #b71c1c; }
    .risk-medium { background: #fff8e1; color: #e65100; }
    .risk-low    { background: var(--accent-light); color: var(--accent); }
    .result-section {
      margin-bottom: 20px;
    }
    .result-section h3 {
      font-size: 14px;
      font-weight: 500;
      color: var(--accent);
      margin: 0 0 8px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 6px;
    }
    .result-section p {
      font-size: 14px;
      margin: 0;
      line-height: 1.8;
      white-space: pre-wrap;
    }
    .save-btn {
      background: var(--card);
      color: var(--accent);
      border: 1px solid var(--accent);
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 14px;
      cursor: pointer;
      margin-top: 10px;
    }
    .save-btn:hover { background: var(--accent-light); }
    .loading-msg {
      font-size: 14px;
      color: var(--text-sub);
      padding: 20px 0;
      display: none;
    }
    .admin-nav {
      margin-bottom: 24px;
      font-size: 14px;
    }
    .admin-nav a {
      color: var(--accent);
      text-decoration: none;
      margin-right: 16px;
    }
    .example-btn {
      font-size: 12px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text-sub);
      padding: 4px 10px;
      border-radius: 6px;
      cursor: pointer;
      margin: 2px 4px 2px 0;
    }
    .example-btn:hover { border-color: var(--accent); color: var(--accent); }
  </style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>AI法令相談窓口</h1>
    <p>状況を入力すると、ナレッジベースと公開ガイドラインを参照して判断根拠を提示します。</p>
  </header>

  <nav class="admin-nav">
    <a href="index.html">← 検索画面へ</a>
    <a href="admin_select.php">条文一覧</a>
    <a href="admin_input.php">条文を追加</a>
  </nav>

  <div class="consult-card">
    <label for="situation" style="display:block;font-size:13px;color:var(--text-sub);margin-bottom:8px;">
      確認したい状況・論点を自由に入力してください
    </label>

    <div class="hint-chips">
      入力例：
      <button class="example-btn" type="button" data-example="新規のTK-GKファンドで投資運用業の登録が必要か、それとも適格機関投資家等特例業務の届出で足りるか確認したい。出資者は適格機関投資家1社と一般投資家3社を予定している。">登録要否の確認</button>
      <button class="example-btn" type="button" data-example="ファンドの運用報酬の計算に誤りがあり、投資家への分配金が予定より少なくなった。この場合、AM会社として善管注意義務・忠実義務上どのような対応が求められるか。">善管注意義務の論点</button>
      <button class="example-btn" type="button" data-example="投資家から「この物件は適合性の原則に反するのでは」と指摘を受けた。どのような観点から検討すればよいか。">適合性の原則</button>
    </div>

    <textarea id="situation" placeholder="例：新規ファンドで投資運用業の登録が必要か確認したい。出資者は適格機関投資家1社と一般投資家3社を予定している。"></textarea>

    <div class="source-checks">
      <div style="margin-bottom:6px;font-weight:500;color:var(--text);">参照ソース</div>
      <label><input type="checkbox" id="src_db" checked> 登録済み法令ナレッジベース（laws_table）</label>
      <label><input type="checkbox" id="src_guide" checked> 投資運用業等登録手続ガイドブック（金融庁）</label>
      <label><input type="checkbox" id="src_conduct" checked> 顧客本位の業務運営（金融庁）</label>
    </div>

    <button id="consultBtn" type="button">判断根拠を調べる</button>
  </div>

  <div class="loading-msg" id="loadingMsg">
    AIがナレッジベースと公開情報を参照しています...
  </div>

  <div class="result-area" id="resultArea">
    <div class="consult-card">
      <div id="riskBadge"></div>

      <div class="result-section">
        <h3>関連する法令・条文</h3>
        <p id="relatedLaws"></p>
      </div>

      <div class="result-section">
        <h3>判断根拠・解説</h3>
        <p id="reasoning"></p>
      </div>

      <div class="result-section">
        <h3>推奨アクション</h3>
        <p id="action"></p>
      </div>

      <div class="result-section">
        <h3>Human-in-the-loop：最終判断は人間が行う</h3>
        <p id="humanNote" style="color:var(--text-sub);font-size:13px;"></p>
      </div>

      <button class="save-btn" id="saveToDbBtn" type="button">
        ＋ この内容をナレッジベースに登録する
      </button>
    </div>
  </div>
</div>

<script src="ai_consult.js"></script>
</body>
</html>
