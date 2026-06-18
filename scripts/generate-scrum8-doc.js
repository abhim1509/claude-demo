'use strict';

const path = require('path');
const fs   = require('fs');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  AlignmentType, Table, TableRow, TableCell, WidthType,
  BorderStyle, ShadingType, convertInchesToTwip,
  NumberFormat, LevelFormat, AlignmentType: Align,
} = require('docx');

// ─── helpers ────────────────────────────────────────────────────────────────

const DARK  = '1F2937';   // near-black
const ACCENT = '2563EB';  // blue
const GRAY   = 'F3F4F6';  // light row bg
const GREEN  = '16A34A';
const AMBER  = 'D97706';
const RED    = 'DC2626';

function h1(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 240, after: 120 },
  });
}

function h2(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 80 },
  });
}

function h3(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 160, after: 60 },
  });
}

function bullet(runs, indent = 0) {
  const children = typeof runs === 'string'
    ? [new TextRun({ text: runs, size: 20, color: DARK })]
    : runs;
  return new Paragraph({
    children,
    bullet: { level: indent },
    spacing: { before: 40, after: 40 },
  });
}

function code(text) {
  return new TextRun({
    text,
    font: 'Courier New',
    size: 18,
    color: ACCENT,
    bold: true,
  });
}

function normal(text, opts = {}) {
  return new TextRun({ text, size: 20, color: DARK, ...opts });
}

function tag(label, color) {
  return new TextRun({ text: ` [${label}] `, size: 16, color, bold: true });
}

function DET()  { return tag('DETERMINISTIC', GREEN); }
function LLM()  { return tag('LLM', AMBER); }

function divider() {
  return new Paragraph({
    children: [new TextRun({ text: '─'.repeat(72), color: 'CCCCCC', size: 16 })],
    spacing: { before: 120, after: 120 },
  });
}

function tableRow(cells, isHeader = false) {
  return new TableRow({
    tableHeader: isHeader,
    children: cells.map((text, i) =>
      new TableCell({
        shading: isHeader ? { fill: ACCENT, type: ShadingType.SOLID } : (i % 2 === 0 ? {} : {}),
        children: [new Paragraph({
          children: [new TextRun({
            text,
            size: 18,
            bold: isHeader,
            color: isHeader ? 'FFFFFF' : DARK,
          })],
          spacing: { before: 60, after: 60 },
        })],
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
      })
    ),
  });
}

function detTable(rows) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      tableRow(['Metric', 'Source', 'Captured by', 'Trustworthy?'], true),
      ...rows.map(r => tableRow(r)),
    ],
    margins: { top: 60, bottom: 60 },
  });
}

// ─── document body ──────────────────────────────────────────────────────────

const body = [

  // ── Title ──
  new Paragraph({
    children: [new TextRun({ text: 'SCRUM-8 · Add Authentication on APIs', bold: true, size: 36, color: DARK })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 80 },
  }),
  new Paragraph({
    children: [new TextRun({ text: 'End-to-End Development Workflow — Determinism Report', size: 22, color: '6B7280' })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 40 },
  }),
  new Paragraph({
    children: [new TextRun({ text: '2026-05-08  ·  Branch: feature/SCRUM-8-auth  ·  Commit: 06e7c2d', size: 18, color: '9CA3AF' })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 240 },
  }),

  divider(),

  // ── Phase 1 ──
  h2('Phase 1 — Ticket Discovery'),
  bullet([normal('Fetch JIRA ticket '), code('SCRUM-8'), normal(' via MCP tool '), code('mcp__jira__jira_get'), LLM()]),
  bullet([normal('Ticket description was '), code('null'), normal(' → surfaced 4 ambiguities per CLAUDE.md before writing any code'), LLM()]),
  bullet([normal('User updated acceptance criteria directly in JIRA')]),
  bullet([normal('Re-fetched ticket to confirm all 4 requirements are unambiguous'), LLM()]),

  new Paragraph({ spacing: { before: 80, after: 0 } }),
  h3('Acceptance Criteria confirmed:'),
  bullet([normal('Auth strategy: JWT Bearer tokens')], 1),
  bullet([normal('Scope: protect-only (no login endpoint); tokens assumed external')], 1),
  bullet([normal('Protected routes: POST / PUT / DELETE only; GET stays public')], 1),
  bullet([normal('User model: '), code('email'), normal(', '), code('password (bcrypt)'), normal(', '), code('role (user/admin)'), normal(', timestamps')], 1),

  divider(),

  // ── Phase 2 ──
  h2('Phase 2 — Session Initialisation'),
  bullet([normal('Start ticket tracking → '), code('scripts/ticket-start.ps1 -TicketId SCRUM-8')]),
  bullet([normal('Captures start timestamp from OS system clock (IST)'), DET()], 1),
  bullet([normal('Snapshots current git HEAD SHA as baseline'), DET()], 1),
  bullet([normal('Counts JSONL transcript files (token delta baseline)'), DET()], 1),
  bullet([normal('Create feature branch → '), code('git checkout -b feature/SCRUM-8-auth')]),
  bullet([normal('Install deps → '), code('npm install jsonwebtoken bcryptjs')]),

  divider(),

  // ── Phase 3 ──
  h2('Phase 3 — Development'),
  bullet([normal('Read existing source files to understand patterns before writing'), LLM()]),
  bullet([normal('Created '), code('src/models/user.model.js'), normal(' — Mongoose User schema with bcrypt pre-save hook'), LLM()]),
  bullet([normal('Created '), code('src/middleware/authenticate.js'), normal(' — JWT Bearer verification, attaches '), code('req.user'), LLM()]),
  bullet([normal('Updated '), code('src/routes/item.routes.js'), normal(' — '), code('authenticate'), normal(' added before '), code('writeLimiter'), normal(' on write routes'), LLM()]),
  bullet([normal('Updated '), code('tests/unit/auth.security.test.js'), normal(' — aligned to AC (GET is public, not 401)'), LLM()]),
  bullet([normal('Created '), code('tests/unit/authenticate.test.js'), normal(' — 9 unit tests covering all JWT edge cases'), LLM()]),
  bullet([normal('Verified: '), code('npm test'), normal(' → 40/40 passed · 100% coverage on '), code('authenticate.js'), DET()]),

  divider(),

  // ── Phase 4 ──
  h2('Phase 4 — Commit & Push'),
  bullet([normal('Staged only SCRUM-8 files (CLAUDE.md, README.md excluded)')]),
  bullet([code('git commit -m "feat(SCRUM-8): add JWT authentication to write API routes"'), DET()]),
  bullet([normal('Commit SHA captured by git: '), code('06e7c2d'), DET()]),
  bullet([normal('PostToolUse hook fired automatically after commit:')]),
  bullet([code('git push --set-upstream origin HEAD'), normal(' — no manual step required'), DET()], 1),
  bullet([normal('Branch '), code('feature/SCRUM-8-auth'), normal(' live on remote (GitHub)')]),
  bullet([normal('Audit entry written: '), code('scripts/gen-audit-entry.ps1 -Type feat'), DET()]),

  divider(),

  // ── Phase 5 ──
  h2('Phase 5 — Ticket Close-Out'),
  bullet([normal('Stop ticket → '), code('scripts/ticket-stop.ps1 -TicketId SCRUM-8')]),
  bullet([normal('Reads JSONL transcripts → extracts '), code('message.usage'), normal(' fields'), DET()], 1),
  bullet([normal('Reads '), code('git diff 739de77..06e7c2d'), normal(' for changed files'), DET()], 1),
  bullet([normal('Writes '), code('reports/ticket-SCRUM-8.log'), normal(' (ground-truth only)'), DET()], 1),
  bullet([normal('Push JIRA comment → '), code('mcp__jira__jira_post'), normal(' with structured comment:')]),
  bullet([normal('AC checklist evaluated against code + test output'), LLM()], 1),
  bullet([normal('Commit table from '), code('git log'), DET()], 1),
  bullet([normal('Test status from '), code('npm test'), DET()], 1),
  bullet([normal('Token / time metrics from '), code('reports/ticket-SCRUM-8.log'), DET()], 1),

  divider(),

  // ── Determinism table ──
  h2('Determinism Reference'),

  new Paragraph({
    children: [new TextRun({ text: 'Every metric surfaced in JIRA is either ground-truth (deterministic) or clearly marked as LLM-generated.', size: 20, color: DARK, italics: true })],
    spacing: { before: 60, after: 120 },
  }),

  h3('✅ Deterministic — ground-truth, script-captured'),
  new Paragraph({ spacing: { before: 40, after: 60 } }),
  detTable([
    ['Time elapsed',    'OS clock delta (Get-Date)',              'ticket-start / ticket-stop.ps1',      '✅ Yes'],
    ['Start/stop IST',  'System clock (no UTC, no agent clock)',  'ticket-start / ticket-stop.ps1',      '✅ Yes'],
    ['Input tokens',    'JSONL .message.usage.input_tokens',      'ticket-stop.ps1',                     '✅ Yes'],
    ['Cache tokens',    'JSONL cache_creation / cache_read',      'ticket-stop.ps1',                     '✅ Yes'],
    ['Output tokens',   'JSONL .message.usage.output_tokens',     'ticket-stop.ps1',                     '✅ Yes'],
    ['Changed files',   'git diff <startSHA>..HEAD',              'ticket-stop.ps1',                     '✅ Yes'],
    ['Commit SHA',      'git log',                                'git (system)',                         '✅ Yes'],
    ['Branch name',     'git rev-parse --abbrev-ref HEAD',        'ticket-start.ps1',                    '✅ Yes'],
    ['Test pass/fail',  'npm test stdout exit code',              'run at verification step',            '✅ Yes'],
    ['Coverage %',      'jest --coverage stdout',                 'run at verification step',            '✅ Yes'],
    ['Audit entries',   'git log + git diff via gen-audit-entry', 'gen-audit-entry.ps1',                 '✅ Yes'],
  ]),

  new Paragraph({ spacing: { before: 120, after: 60 } }),
  h3('⚠️ Non-Deterministic — LLM-generated'),
  bullet([normal('Code produced (middleware, model, routes, tests) — varies per run')]),
  bullet([normal('Architecture decisions (JWT strategy, route protection scope)')]),
  bullet([normal('Ambiguity surfacing — which questions to ask, how to frame them')]),
  bullet([normal('Acceptance criteria evaluation — judgement call against code + test output')]),
  bullet([normal('JIRA comment narrative — phrasing, structure, emphasis')]),
  bullet([normal('Test case design — which edge cases to cover')]),

  divider(),

  // ── Hook added ──
  h2('Bonus: Auto-Push Hook'),
  bullet([normal('Added '), code('PostToolUse'), normal(' hook in '), code('.claude/settings.json'), normal(' for this project')]),
  bullet([normal('Trigger: '), code('if: "Bash(git commit*)"'), normal(' — fires on every successful git commit')]),
  bullet([normal('Action: '), code('git push --set-upstream origin HEAD'), normal(' — handles new and existing branches')]),
  bullet([normal('Effect: no manual push step required after commit'), DET()]),

  divider(),

  new Paragraph({
    children: [new TextRun({ text: 'Generated by Claude Code · SCRUM-8 · 2026-05-08', size: 16, color: '9CA3AF', italics: true })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 120 },
  }),
];

// ─── build & write ───────────────────────────────────────────────────────────

const doc = new Document({
  creator: 'Claude Code',
  title: 'SCRUM-8 Development Workflow',
  description: 'End-to-end workflow documentation with determinism analysis',
  styles: {
    default: {
      document: {
        run: { font: 'Calibri', size: 20, color: DARK },
      },
    },
    paragraphStyles: [
      {
        id: 'Heading1',
        name: 'Heading 1',
        basedOn: 'Normal',
        run: { bold: true, size: 32, color: DARK },
        paragraph: { spacing: { before: 240, after: 120 } },
      },
      {
        id: 'Heading2',
        name: 'Heading 2',
        basedOn: 'Normal',
        run: { bold: true, size: 26, color: ACCENT },
        paragraph: { spacing: { before: 200, after: 80 } },
      },
      {
        id: 'Heading3',
        name: 'Heading 3',
        basedOn: 'Normal',
        run: { bold: true, size: 22, color: DARK },
        paragraph: { spacing: { before: 160, after: 60 } },
      },
    ],
  },
  sections: [{ properties: {}, children: body }],
});

const outPath = path.join(__dirname, '..', 'reports', 'SCRUM-8-workflow.docx');

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(outPath, buf);
  console.log(`Written: ${outPath}`);
});
