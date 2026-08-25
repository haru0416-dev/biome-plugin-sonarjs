# biome-plugin-sonarjs

[Biome](https://biomejs.dev/) 2.x 向けの [GritQL](https://biomejs.dev/linter/plugins/) プラグインです。[eslint-plugin-sonarjs](https://github.com/SonarSource/eslint-plugin-sonarjs)（v1 のクラシックルールセット）のうち、GritQL で表現できる構文ルールを移植しています。

Biome 本体に既にあるルール（認知的複雑度、`prefer-while` など）は重複させず、README の対応表に任せています。型情報や CFG が必要なルールは現状の GritQL では書けないため、未移植として明示しています。

## 必要環境

- Node.js 18 以上
- `@biomejs/biome` 2.0.0 以上（GritQL プラグイン）
- 自動修正付きルールを使う場合は Biome 2.5.0 以上

## インストール

```bash
npm install -D biome-plugin-sonarjs @biomejs/biome
```

## 使い方

各ルールは `.grit` ファイルです。`biome.json` の `plugins` にパスを列挙します。

```bash
npx biome-sonarjs init
```

手動で書く場合:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.5.10/schema.json",
  "linter": { "enabled": true },
  "plugins": [
    "./node_modules/biome-plugin-sonarjs/rules/no-all-duplicated-branches.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-duplicated-branches.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-identical-conditions.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-identical-expressions.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-nested-switch.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-nested-template-literals.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-small-switch.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-redundant-boolean.grit",
    "./node_modules/biome-plugin-sonarjs/rules/prefer-immediate-return.grit",
    "./node_modules/biome-plugin-sonarjs/rules/prefer-single-boolean-return.grit",
    "./node_modules/biome-plugin-sonarjs/rules/prefer-object-literal.grit",
    "./node_modules/biome-plugin-sonarjs/rules/no-redundant-jump.grit"
  ]
}
```

Biome が npm パッケージの `biome-manifest.jsonc` を解決できるバージョンでは、次でも同じです。

```json
{
  "plugins": ["biome-plugin-sonarjs"]
}
```

パス一覧だけ欲しいときは:

```bash
npx biome-sonarjs paths
npx biome-sonarjs paths --all
npx biome-sonarjs rules
```

`elseif-without-else` と `no-inverted-boolean-check` は本家 recommended でもオフなので、`--all` を付けたときだけ入ります。

診断の抑制は Biome の `lint/plugin` コメントを使います。

```js
// biome-ignore lint/plugin: identical operands are intentional here
const alwaysZero = width - width;
```

## 移植済みルール

| ルール | ESLint | recommended | 自動修正 |
| --- | --- | :---: | :---: |
| `no-all-duplicated-branches` | `sonarjs/no-all-duplicated-branches` | yes | — |
| `no-duplicated-branches` | `sonarjs/no-duplicated-branches` | yes | — |
| `no-identical-conditions` | `sonarjs/no-identical-conditions` | yes | — |
| `no-identical-expressions` | `sonarjs/no-identical-expressions` | yes | — |
| `elseif-without-else` | `sonarjs/elseif-without-else` | — | — |
| `no-nested-switch` | `sonarjs/no-nested-switch` | yes | — |
| `no-nested-template-literals` | `sonarjs/no-nested-template-literals` | yes | — |
| `no-small-switch` | `sonarjs/no-small-switch` | yes | — |
| `no-inverted-boolean-check` | `sonarjs/no-inverted-boolean-check` | — | safe |
| `no-redundant-boolean` | `sonarjs/no-redundant-boolean` | yes | safe |
| `prefer-immediate-return` | `sonarjs/prefer-immediate-return` | yes | — |
| `prefer-single-boolean-return` | `sonarjs/prefer-single-boolean-return` | yes | safe |
| `prefer-object-literal` | `sonarjs/prefer-object-literal` | yes | — |
| `no-redundant-jump` | `sonarjs/no-redundant-jump` | yes | — |

自動修正は `biome check --write`（safe）で適用されます。

## Biome 本体で足りるルール

これらは移植せず、Biome の対応ルールを使ってください。

| eslint-plugin-sonarjs | Biome |
| --- | --- |
| `cognitive-complexity` | `complexity/noExcessiveCognitiveComplexity` |
| `prefer-while` | `complexity/useWhile` |
| `no-useless-catch` | `complexity/noUselessCatch` |
| `no-collapsible-if` | `style/useCollapsedIf` |
| `no-identical-expressions` の比較演算 | `suspicious/noSelfCompare` |
| `no-identical-conditions` の一部 | `suspicious/noDuplicateElseIf` |
| `no-redundant-jump` の末尾 `return` | `complexity/noUselessReturn` |

`no-identical-expressions` プラグイン側は `&&` `||` `??` や `-` `/` などの演算に絞っています。`===` の自己比較は Biome の `noSelfCompare` に任せ、NaN 判定 (`x !== x`) との衝突を避けます。`1 << 1` は本家と同じく無視します。

## 未移植（GritQL では書けない）

次は型情報・データフロー・CFG・しきい値オプションが必要で、Biome の GritQL プラグインでは正確に再現できません。

- `max-switch-cases`（件数しきい値）
- `no-collection-size-mischeck`（型情報）
- `no-duplicate-string`（出現回数しきい値）
- `no-element-overwrite` / `no-empty-collection` / `no-unused-collection`（データフロー）
- `no-extra-arguments` / `no-ignored-return` / `no-use-of-empty-return-value`（型・シグネチャ）
- `no-gratuitous-expressions`（定数畳み込み）
- `no-identical-functions`（関数本体の横断比較）
- `no-one-iteration-loop`（CFG）
- `no-same-line-conditional`（トークン位置）
- `non-existent-operator`（`=+` のような空白依存）

eslint-plugin-sonarjs 2.x が公開している SonarJS 全ルール（セキュリティ・テスト・a11y など）も対象外です。このパッケージは v1 の「バグ / コードスメル」サブセットが対象です。

## 本家との違い

- ルールオプションはありません。Biome の GritQL プラグインは `biome.json` からオプションを受け取れません。
- `no-duplicated-branches` の「1 行だけの分岐は無視」例外は未実装で、本家より厳しくなることがあります。
- `no-duplicated-branches` / `no-identical-conditions` は if/else-if 連鎖内の「隣接する 2 分岐」と「1 つ飛ばした 2 分岐」の重複を AST ベースで検出します（末尾に `else` が付いていても検出できます）。4 分岐以上離れた組み合わせは検出しません。
- `no-redundant-jump` はループ末尾の冗長な `continue` に限定しています。ループ内に複数の `continue` がある場合、末尾側のものだけを対象にします。
- `prefer-immediate-return` は `function` 宣言で `const` してすぐ `return` する形だけを検出します。アロー関数式やメソッドの本体は未対応です。
- `prefer-single-boolean-return` は if/else 形と、else を省略して直後に `return true/false;` が続く形の両方を検出します。自動修正は if/else 形のみです。
- `no-small-switch` / `no-nested-switch` はソーステキスト上の `case ...:` / `switch (` の出現回数を使うヒューリスティックです。文字列やコメントの中に偶然同じトークンが現れると誤検知・検知漏れの可能性が残ります。
- 診断カテゴリは Biome 上 `plugin` です。ルールごとに severity を変える UI はまだありません。無効化したいルールは `plugins` 配列からその `.grit` を外してください。
- パターンは構文マッチです。本家 ESLint 実装の全エッジケースはカバーしません。

## 開発

```bash
npm install
npm test
```

テストは `@biomejs/biome` の CLI で各 `.grit` を実際に走らせます。

## ライセンス

MIT

ルールの意図は SonarSource の eslint-plugin-sonarjs ドキュメントに基づきます。実装は GritQL のオリジナルです。
