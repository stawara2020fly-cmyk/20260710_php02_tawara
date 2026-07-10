// ai_consult.js
// 状況入力 → DBから関連条文取得 → Claude API → 判断パッケージ表示 → ナレッジ登録

const consultBtn  = document.getElementById('consultBtn');
const situationEl = document.getElementById('situation');
const loadingMsg  = document.getElementById('loadingMsg');
const resultArea  = document.getElementById('resultArea');
const saveToDbBtn = document.getElementById('saveToDbBtn');

// 入力例ボタン
document.querySelectorAll('.example-btn').forEach(function(btn) {
  btn.addEventListener('click', function() {
    situationEl.value = btn.dataset.example;
    situationEl.focus();
  });
});

// 相談実行
consultBtn.addEventListener('click', runConsult);

async function runConsult() {
  const situation = situationEl.value.trim();
  if (situation === '') {
    alert('状況を入力してください。');
    return;
  }

  // UI初期化
  resultArea.classList.remove('visible');
  loadingMsg.style.display = 'block';
  consultBtn.disabled = true;

  try {
    // ---- Step1: DBから関連条文を取得（既存のsearch.phpを流用） ----
    // 状況文からキーワードを抽出して検索（最初の10文字前後で検索）
    const keywords = extractKeywords(situation);
    let dbContext = '';

    for (const kw of keywords) {
      const res = await fetch('search.php?keyword=' + encodeURIComponent(kw));
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          data.results.forEach(function(r) {
            const tags = Array.isArray(r.tags) ? r.tags.join('、') : r.tags;
            dbContext += `【${r.law_name} ${r.article_label}】${r.summary}（関連タグ：${tags}）\n`;
          });
        }
      }
    }

    // ---- Step2: 参照ソースの設定 ----
    const srcDb      = document.getElementById('src_db').checked;
    const srcGuide   = document.getElementById('src_guide').checked;
    const srcConduct = document.getElementById('src_conduct').checked;

    let sourceText = '';
    if (srcDb && dbContext) {
      sourceText += `\n【登録済みナレッジベースより関連条文】\n${dbContext}\n`;
    }
    if (srcGuide) {
      sourceText += `\n【参照ガイドライン】投資運用業等登録手続ガイドブック（金融庁）\nhttps://www.fsa.go.jp/policy/marketentry/guidebook/index.html\n`;
    }
    if (srcConduct) {
      sourceText += `\n【参照ガイドライン】顧客本位の業務運営に関する原則（金融庁）\nhttps://www.fsa.go.jp/policy/kokyakuhoni/kokyakuhoni.html\n`;
    }

    // ---- Step3: Claude APIへ送信 ----
    const prompt = buildPrompt(situation, sourceText);
    const result = await callClaudeAPI(prompt);

    // ---- Step4: 結果を画面に表示 ----
    renderResult(result, situation);

  } catch (err) {
    alert('エラーが発生しました：' + err.message);
  } finally {
    loadingMsg.style.display = 'none';
    consultBtn.disabled = false;
  }
}

// キーワード抽出（シンプルに、状況文を単語に分割して上位3つを返す）
function extractKeywords(text) {
  const stopWords = ['について', 'したい', 'ですか', 'のか', 'した', 'ている', 'おり', 'ため', 'こと', 'もの', 'どの', 'どう', 'いる', 'ある', 'する', 'なる', 'れる', 'られ', 'から', 'まで', 'また', 'かつ', 'および', '場合', '必要', '確認'];
  const words = text.replace(/[、。！？\n]/g, ' ').split(/\s+/).filter(function(w) {
    return w.length >= 4 && !stopWords.some(function(s) { return w.includes(s); });
  });
  // 重複排除して最大3つ
  return [...new Set(words)].slice(0, 3);
}

// Claude APIへのプロンプト構築
function buildPrompt(situation, sourceText) {
  return `あなたは不動産私募ファンド（TK-GKスキーム）の運用会社のコンプライアンス支援AIです。
金融商品取引法・宅地建物取引業法・資産運用業協会の自主規制に精通しています。

以下の状況について、参照情報をもとに判断根拠を提示してください。

【確認したい状況】
${situation}

${sourceText}

以下のJSON形式のみで回答してください。前後に説明文やMarkdownは不要です。

{
  "risk_level": "高 or 中 or 低",
  "related_laws": "関連する条文・ガイドラインの列挙（箇条書き）",
  "reasoning": "判断根拠・解説（200〜300字程度）",
  "action": "推奨アクション（具体的に何をすべきか）",
  "human_note": "AIによる自動判断の限界・人間が最終確認すべき点"
}`;
}

// Claude API呼び出し（ai_api.phpプロキシ経由）
async function callClaudeAPI(prompt) {
  const response = await fetch('ai_api.php', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt: prompt })
  });

  if (!response.ok) {
    throw new Error('APIエラー: ' + response.status);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  const text = data.content.map(function(i) { return i.text || ''; }).join('');

  // JSON部分を抽出してパース
  const clean = text.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
}

// 結果を画面に描画
function renderResult(result, situation) {
  // リスクバッジ
  const badge = document.getElementById('riskBadge');
  const riskClass = result.risk_level === '高' ? 'risk-high' : result.risk_level === '中' ? 'risk-medium' : 'risk-low';
  badge.innerHTML = `<span class="risk-badge ${riskClass}">リスク：${result.risk_level}</span>`;

  document.getElementById('relatedLaws').textContent = result.related_laws;
  document.getElementById('reasoning').textContent   = result.reasoning;
  document.getElementById('action').textContent      = result.action;
  document.getElementById('humanNote').textContent   = result.human_note;

  resultArea.classList.add('visible');

  // 「ナレッジベースに登録する」ボタンの動作
  saveToDbBtn.onclick = function() {
    // admin_input.phpにパラメータを渡して開く
    const params = new URLSearchParams({
      law_name:      '金融商品取引法',
      law_id:        '323AC0000000025',
      article_label: '（AI相談より）',
      article_num:   '',
      category:      'AI相談ログ',
      tags:          'AI生成,' + result.risk_level + 'リスク',
      summary:       `【相談内容】${situation}\n\n【判断根拠】${result.reasoning}\n\n【推奨アクション】${result.action}`
    });
    window.open('admin_input.php?' + params.toString(), '_blank');
  };
}
