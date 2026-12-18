// Điểm vào các module mới. app.html (code gốc Planly) gọi qua window.LichViet.
import { ENV } from './env.js';
import * as model from './lib/model.js';
import * as abbrev from './lib/abbrev.js';
import { parseScript } from './lib/parse-script.js';
import { parseText, isFramed } from './lib/parse-text.js';
import { validate } from './lib/validate.js';
import * as scheduler from './lib/scheduler.js';
import * as history from './lib/history.js';
import * as backup from './lib/backup.js';
import * as shortcuts from './lib/shortcuts.js';
import * as gemini from './lib/ai/gemini.js';
import * as ner from './lib/ai/ner.js';
import { openQuick } from './lib/nhap.js';
import * as lenh from './lib/lenh.js';
import { openBugNote } from './lib/ghiloi.js';

window.LichViet = {
  ENV, model, abbrev, parseScript, parseText, isFramed, validate,
  scheduler, history, backup, shortcuts, ai: { gemini, ner }, openQuick, openBugNote, lenh,
};

if (ENV.MODE === 'dev') console.log('[LichViet] đã nạp module', ENV.APP_VERSION);
