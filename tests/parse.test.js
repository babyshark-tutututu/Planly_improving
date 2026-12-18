import { parseScript, parseScriptLines } from '../src/lib/parse-script.js';
import { parseText, parseTextLines } from '../src/lib/parse-text.js';
import { expand } from '../src/lib/abbrev.js';
import { parseCommand, commandOf, findTargets } from '../src/lib/lenh.js';

const NOW = new Date('2026-12-01T16:00:00+07:00'); // thứ Ba 01/12/2026

function normalize(value) {
  if (Array.isArray(value)) return value.map(normalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort().map(key => [key, normalize(value[key])])
    );
  }
  return value;
}

function eq(thuc, mong, ten) {
  const actual = JSON.stringify(normalize(thuc));
  const expected = JSON.stringify(normalize(mong));
  if (actual !== expected) {
    throw new Error(`${ten}: mong ${expected}, ra ${actual}`);
  }
}

function checkShape(result) {
  eq(result !== null && typeof result === 'object', true, 'kết quả là object');
  eq(typeof result.source, 'string', 'kiểu source');
  eq(typeof result.raw, 'string', 'kiểu raw');
  eq(['fixed', 'flexible'].includes(result.kind), true, 'kind hợp lệ');
  eq(result.fields !== null && typeof result.fields === 'object', true, 'fields');
  eq(Array.isArray(result.needsConfirm), true, 'needsConfirm là mảng');
  eq(Array.isArray(result.errors), true, 'errors là mảng');

  for (const key of ['needsConfirm', 'errors']) {
    eq(result[key].every(item => typeof item === 'string'), true, `${key} chứa chuỗi`);
  }

  const f = result.fields;
  for (const key of [
    'date', 'hour', 'minute', 'title', 'dur',
    'pri', 'deadline', 'untilDone', 'repeat', 'tags', 'note'
  ]) {
    eq(Object.prototype.hasOwnProperty.call(f, key), true, `fields có ${key}`);
  }

  eq(typeof f.title, 'string', 'kiểu title');
  eq([1, 2, 3, 4].includes(f.pri), true, 'pri hợp lệ');
  eq(typeof f.untilDone, 'boolean', 'kiểu untilDone');
  eq(Array.isArray(f.tags), true, 'tags là mảng');
  eq(f.tags.every(tag => typeof tag === 'string'), true, 'tags chứa chuỗi');
}

function checkFields(result, expected, kind = 'flexible') {
  checkShape(result);
  eq(result.kind, kind, 'kind');
  for (const [key, value] of Object.entries(expected)) {
    eq(result.fields[key], value, `fields.${key}`);
  }
}

function checkValid(result, expected, kind = 'flexible') {
  checkFields(result, expected, kind);
  eq(result.errors, [], 'errors');
}

function checkError(result, kind = 'flexible') {
  checkShape(result);
  eq(result.kind, kind, 'kind');
  eq(result.errors.length > 0, true, 'có lỗi cú pháp hoặc dữ liệu');
}

function textFields(overrides = {}) {
  return {
    date: '2026-12-02',
    hour: 9,
    minute: 30,
    title: 'đọc sách',
    dur: null,
    pri: 2,
    deadline: null,
    untilDone: false,
    repeat: null,
    tags: [],
    ...overrides
  };
}

function scriptFields(overrides = {}) {
  return {
    date: null,
    hour: null,
    minute: null,
    title: 'Đọc sách',
    dur: null,
    pri: 2,
    deadline: null,
    untilDone: false,
    repeat: null,
    tags: [],
    ...overrides
  };
}

export const tests = [
  {
    name: 'Text: báo cáo ngày mai, thời lượng, ưu tiên và hạn cùng ngày',
    run: () => {
      const r = parseText('mai 9 30 làm bcao 1h p1 hạn 17h', NOW);
      checkValid(r, textFields({
        title: 'làm báo cáo',
        dur: 60,
        pri: 1,
        deadline: '2026-12-02T17:00'
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: thứ Năm gần nhất và ưu tiên mặc định',
    run: () => {
      const r = parseText('t5 19 00 học lý 45p', NOW);
      checkValid(r, textFields({
        date: '2026-12-03',
        hour: 19,
        minute: 0,
        title: 'học lý',
        dur: 45
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: dấu hỏi cuối dòng yêu cầu xác nhận thời lượng',
    run: () => {
      const r = parseText('hn 10 00 làm bài ?', NOW);
      checkValid(r, textFields({
        date: '2026-12-01',
        hour: 10,
        minute: 0,
        title: 'làm bài',
        untilDone: true
      }));
      eq(r.needsConfirm.some(s => s.includes('thời lượng')), true, 'xác nhận thời lượng');
    }
  },
  {
    name: 'Text: chưa có ngày giờ, thời lượng 30 phút và ưu tiên thấp',
    run: () => {
      const r = parseText('- - - đọc sách 30p p3', NOW);
      checkValid(r, textFields({
        date: null,
        hour: null,
        minute: null,
        dur: 30,
        pri: 3
      }));
    }
  },
  {
    name: 'Text: mốt và thời lượng dạng phút m',
    run: () => {
      const r = parseText('mốt 18 15 chạy bộ 45m p2', NOW);
      checkValid(r, textFields({
        date: '2026-12-03',
        hour: 18,
        minute: 15,
        title: 'chạy bộ',
        dur: 45
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: thứ Ba phải là tuần sau, không phải hôm nay',
    run: () => {
      const r = parseText('t3 9 30 đọc sách', NOW);
      checkValid(r, textFields({ date: '2026-12-08' }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: thứ Hai gần nhất sau hôm nay',
    run: () => {
      const r = parseText('t2 9 30 đọc sách', NOW);
      checkValid(r, textFields({ date: '2026-12-07' }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: Chủ nhật gần nhất sau hôm nay',
    run: () => {
      const r = parseText('cn 9 30 đọc sách', NOW);
      checkValid(r, textFields({ date: '2026-12-06' }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: ngày tháng cụ thể và thời lượng một giờ rưỡi',
    run: () => {
      const r = parseText('5/12 14 05 ôn toán 1h30 p1', NOW);
      checkValid(r, textFields({
        date: '2026-12-05',
        hour: 14,
        minute: 5,
        title: 'ôn toán',
        dur: 90,
        pri: 1
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: hạn có ngày tháng riêng',
    run: () => {
      const r = parseText('mai 9 30 đọc sách 30p hạn 5/12 17h', NOW);
      checkValid(r, textFields({
        dur: 30,
        deadline: '2026-12-05T17:00'
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: chuẩn hóa nhiều chữ viết tắt trong tiêu đề',
    run: () => {
      const r = parseText('mai 9 30 lm bcao qtrong 45p', NOW);
      checkValid(r, textFields({
        title: 'làm báo cáo quan trọng',
        dur: 45
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: thiếu thời lượng giữ null, không tự áp mặc định',
    run: () => {
      const r = parseText('mai 9 30 đọc sách p3', NOW);
      checkValid(r, textFields({ pri: 3 }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: chấp nhận giờ và phút lớn nhất',
    run: () => {
      const r = parseText('mai 23 59 ghi nhật ký 5p', NOW);
      checkValid(r, textFields({
        hour: 23,
        minute: 59,
        title: 'ghi nhật ký',
        dur: 5
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: 06 giờ không thuộc khoảng giờ cần xác nhận',
    run: () => {
      const r = parseText('mai 6 00 tập thể dục 30p', NOW);
      checkValid(r, textFields({
        hour: 6,
        minute: 0,
        title: 'tập thể dục',
        dur: 30
      }));
      eq(r.needsConfirm, [], 'needsConfirm');
    }
  },
  {
    name: 'Text: ngày đã biết nhưng chưa có giờ và phút',
    run: () => {
      const r = parseText('mai - - đọc sách 1h', NOW);
      checkValid(r, textFields({
        hour: null,
        minute: null,
        dur: 60
      }));
    }
  },
  {
    name: 'Text mơ hồ: 03 giờ cần xác nhận',
    run: () => {
      const r = parseText('mai 3 00 họp nhóm', NOW);
      checkValid(r, textFields({
        hour: 3,
        minute: 0,
        title: 'họp nhóm'
      }));
      eq(r.needsConfirm.length > 0, true, 'cần xác nhận giờ sớm');
    }
  },
  {
    name: 'Text mơ hồ: 00 giờ cần xác nhận',
    run: () => {
      const r = parseText('mai 0 00 đọc sách', NOW);
      checkValid(r, textFields({ hour: 0, minute: 0 }));
      eq(r.needsConfirm.length > 0, true, 'cần xác nhận 00 giờ');
    }
  },
  {
    name: 'Text mơ hồ: 05 giờ vẫn cần xác nhận',
    run: () => {
      const r = parseText('mai 5 59 đọc sách', NOW);
      checkValid(r, textFields({ hour: 5, minute: 59 }));
      eq(r.needsConfirm.length > 0, true, 'cần xác nhận 05 giờ');
    }
  },
  {
    name: 'Text mơ hồ: ngày 30/11 đã qua, không tự chuyển sang năm sau',
    run: () => {
      const r = parseText('30/11 9 30 đọc sách', NOW);
      checkValid(r, textFields({ date: '2026-11-30' }));
      eq(r.needsConfirm.length > 0, true, 'cần xác nhận ngày đã qua');
    }
  },
  {
    name: 'Text sai: giờ 24 vượt giới hạn',
    run: () => {
      const r = parseText('mai 24 00 đọc sách 30p p1', NOW);
      checkError(r);
      checkFields(r, {
        date: '2026-12-02',
        title: 'đọc sách',
        dur: 30,
        pri: 1
      });
    }
  },
  {
    name: 'Text sai: phút 60 vượt giới hạn',
    run: () => {
      const r = parseText('mai 9 60 đọc sách 45p p3', NOW);
      checkError(r);
      checkFields(r, {
        date: '2026-12-02',
        title: 'đọc sách',
        dur: 45,
        pri: 3
      });
    }
  },
  {
    name: 'Text sai: thiếu tên việc sau khi tách thời lượng và ưu tiên',
    run: () => {
      const r = parseText('mai 9 30 45p p1', NOW);
      checkError(r);
      checkFields(r, {
        date: '2026-12-02',
        hour: 9,
        minute: 30,
        title: '',
        dur: 45,
        pri: 1
      });
    }
  },
  {
    name: 'Script: Toán lặp thứ Hai, hạn lặp suy ra năm sau',
    run: () => {
      const r = parseScript('- Toán 1h30m @every t2 7h until 15/1 #hoc', NOW);
      checkValid(r, {
        title: 'Toán',
        hour: 7,
        minute: 0,
        dur: 90,
        pri: 2,
        deadline: null,
        untilDone: false,
        repeat: {
          freq: 'weekly',
          weekday: 1,
          until: '2027-01-15'
        },
        tags: ['hoc']
      }, 'fixed');
    }
  },
  {
    name: 'Script: Lý lặp thứ Năm lúc 19 giờ',
    run: () => {
      const r = parseScript('- Lý 45m @every t5 19h #hoc', NOW);
      checkValid(r, {
        title: 'Lý',
        hour: 19,
        minute: 0,
        dur: 45,
        pri: 2,
        deadline: null,
        untilDone: false,
        repeat: { freq: 'weekly', weekday: 4, until: null },
        tags: ['hoc']
      }, 'fixed');
    }
  },
  {
    name: 'Script: việc không có lịch là flexible',
    run: () => {
      const r = parseScript('- Đọc sách', NOW);
      checkValid(r, scriptFields());
    }
  },
  {
    name: 'Script: thời lượng một giờ và ưu tiên cao',
    run: () => {
      const r = parseScript('- Đọc sách 1h p1', NOW);
      checkValid(r, scriptFields({ dur: 60, pri: 1 }));
    }
  },
  {
    name: 'Script: thời lượng phút và nhiều nhãn',
    run: () => {
      const r = parseScript('- Đọc sách 45m p3 #hoc #canhan', NOW);
      checkValid(r, scriptFields({
        dur: 45,
        pri: 3,
        tags: ['hoc', 'canhan']
      }));
    }
  },
  {
    name: 'Script: lịch hằng ngày với giờ có phút',
    run: () => {
      const r = parseScript('- Tập thể dục 30m @daily 7h30', NOW);
      checkValid(r, {
        title: 'Tập thể dục',
        hour: 7,
        minute: 30,
        dur: 30,
        pri: 2,
        deadline: null,
        untilDone: false,
        repeat: { freq: 'daily', weekday: null, until: null },
        tags: []
      }, 'fixed');
    }
  },
  {
    name: 'Script: lịch hằng ngày có ngày kết thúc cùng năm',
    run: () => {
      const r = parseScript('- Đọc sách 45m @daily 19h until 31/12 p1 #hoc', NOW);
      checkValid(r, {
        title: 'Đọc sách',
        hour: 19,
        minute: 0,
        dur: 45,
        pri: 1,
        deadline: null,
        untilDone: false,
        repeat: {
          freq: 'daily',
          weekday: null,
          until: '2026-12-31'
        },
        tags: ['hoc']
      }, 'fixed');
    }
  },
  {
    name: 'Script: lịch một lần có ngày tháng vẫn là flexible',
    run: () => {
      const r = parseScript('- Nộp bài 30m @5/12 19h p1 #hoc', NOW);
      checkValid(r, scriptFields({
        date: '2026-12-05',
        hour: 19,
        minute: 0,
        title: 'Nộp bài',
        dur: 30,
        pri: 1,
        tags: ['hoc']
      }));
    }
  },
  {
    name: 'Script: tên thứ tiếng Anh ánh xạ mon đến sun',
    run: () => {
      const days = [
        ['mon', 1], ['tue', 2], ['wed', 3], ['thu', 4],
        ['fri', 5], ['sat', 6], ['sun', 7]
      ];
      for (const [day, weekday] of days) {
        const r = parseScript(`- Học 45m @every ${day} 19h #hoc`, NOW);
        checkValid(r, {
          title: 'Học',
          hour: 19,
          minute: 0,
          dur: 45,
          pri: 2,
          deadline: null,
          untilDone: false,
          repeat: { freq: 'weekly', weekday, until: null },
          tags: ['hoc']
        }, 'fixed');
      }
    }
  },
  {
    name: 'Script: tên thứ tiếng Việt ánh xạ t2 đến cn',
    run: () => {
      const days = [
        ['t2', 1], ['t3', 2], ['t4', 3], ['t5', 4],
        ['t6', 5], ['t7', 6], ['cn', 7]
      ];
      for (const [day, weekday] of days) {
        const r = parseScript(`- Học 1h @every ${day} 7h30 p2`, NOW);
        checkValid(r, {
          title: 'Học',
          hour: 7,
          minute: 30,
          dur: 60,
          pri: 2,
          deadline: null,
          untilDone: false,
          repeat: { freq: 'weekly', weekday, until: null },
          tags: []
        }, 'fixed');
      }
    }
  },
  {
    name: 'Script: lịch hằng ngày không có thời lượng giữ null',
    run: () => {
      const r = parseScript('- Uống nước @daily 9h', NOW);
      checkValid(r, {
        title: 'Uống nước',
        hour: 9,
        minute: 0,
        dur: null,
        pri: 2,
        deadline: null,
        untilDone: false,
        repeat: { freq: 'daily', weekday: null, until: null },
        tags: []
      }, 'fixed');
    }
  },
  {
    name: 'Script: tiêu đề chứa số không bị nhận nhầm thành thời lượng',
    run: () => {
      const r = parseScript('- Làm bài 12 trang 5 45m p2 #hoc', NOW);
      checkValid(r, scriptFields({
        title: 'Làm bài 12 trang 5',
        dur: 45,
        tags: ['hoc']
      }));
    }
  },
  {
    name: 'Script: ưu tiên thấp trong lịch lặp hằng tuần',
    run: () => {
      const r = parseScript('- Dọn phòng 1h @every cn 9h p3 #nha', NOW);
      checkValid(r, {
        title: 'Dọn phòng',
        hour: 9,
        minute: 0,
        dur: 60,
        pri: 3,
        deadline: null,
        untilDone: false,
        repeat: { freq: 'weekly', weekday: 7, until: null },
        tags: ['nha']
      }, 'fixed');
    }
  },
  {
    name: 'Script: giờ phút lớn nhất trong lịch một lần',
    run: () => {
      const r = parseScript('- Ghi nhật ký 5m @5/12 23h59', NOW);
      checkValid(r, scriptFields({
        date: '2026-12-05',
        hour: 23,
        minute: 59,
        title: 'Ghi nhật ký',
        dur: 5
      }));
    }
  },
  {
    name: 'Script: ngày kết thúc lặp tháng 12 vẫn thuộc năm hiện tại',
    run: () => {
      const r = parseScript('- Ôn tập 1h @every t7 8h until 15/12', NOW);
      checkValid(r, {
        title: 'Ôn tập',
        hour: 8,
        minute: 0,
        dur: 60,
        pri: 2,
        deadline: null,
        untilDone: false,
        repeat: {
          freq: 'weekly',
          weekday: 6,
          until: '2026-12-15'
        },
        tags: []
      }, 'fixed');
    }
  },
  {
    name: 'Script sai: dòng rỗng vẫn trả object có errors',
    run: () => {
      const r = parseScript('', NOW);
      checkError(r);
      eq(r.fields.title, '', 'title dòng rỗng');
    }
  },
  {
    name: 'Script sai: thiếu dấu gạch đầu dòng',
    run: () => {
      const r = parseScript('Đọc sách 45m', NOW);
      checkError(r);
    }
  },
  {
    name: 'Script sai: chỉ có dấu gạch, thiếu tiêu đề',
    run: () => {
      const r = parseScript('-', NOW);
      checkError(r);
      eq(r.fields.title, '', 'title trống');
    }
  },
  {
    name: 'Script sai: thứ không hợp lệ',
    run: () => {
      const r = parseScript('- Học 45m @every t8 19h', NOW);
      checkShape(r);
      eq(r.errors.length > 0, true, 'thứ t8 phải có lỗi');
    }
  },
  {
    name: 'Script sai: lịch một lần có giờ 24',
    run: () => {
      const r = parseScript('- Học 45m @5/12 24h', NOW);
      checkError(r);
    }
  },
  {
    name: 'Script sai: lịch một lần có phút 60',
    run: () => {
      const r = parseScript('- Học 45m @5/12 7h60', NOW);
      checkError(r);
    }
  },
  {
    name: 'Script sai: thiếu giờ sau @every',
    run: () => {
      const r = parseScript('- Học 45m @every t2', NOW);
      checkShape(r);
      eq(r.errors.length > 0, true, '@every thiếu giờ phải có lỗi');
    }
  }
  ,
  {
    name: 'Script: hạn chót có ngày và giờ',
    run: () => {
      const r = parseScript('- Nộp bài 30m !5/12 17h p1', NOW);
      checkValid(r, scriptFields({
        title: 'Nộp bài',
        dur: 30,
        pri: 1,
        deadline: '2026-12-05T17:00'
      }));
    }
  },
  {
    name: 'Script: hạn chỉ có giờ hiểu là hôm nay',
    run: () => {
      const r = parseScript('- Nộp bài !17h', NOW);
      checkValid(r, scriptFields({
        title: 'Nộp bài',
        deadline: '2026-12-01T17:00'
      }));
    }
  }
];

// ---------- Thêm ngày 02/12: chữ viết tắt mới, chỗ hở của Text/Script, dán nhiều dòng ----------
tests.push(
  {
    name: 'Viết tắt: thay nhiều chữ trong một câu, giữ dấu phẩy',
    run: () => eq(expand('đi bch với mk ở vh,'), 'đi bóng chuyền với Minh Khôi ở sân Vĩnh Hiệp,', 'expand')
  },
  {
    name: 'Viết tắt: chữ hoa và dấu chấm vẫn nhận',
    run: () => eq(expand('Ktpl. Qt'), 'Kinh tế pháp luật. Anh Trung', 'expand')
  },
  {
    name: 'Viết tắt: không thay chữ chỉ giống một phần',
    run: () => eq(expand('lmao bcaox mkk'), 'lmao bcaox mkk', 'expand')
  },
  {
    name: 'Viết tắt: các cách gọi khác nhau cùng ra một tên',
    run: () => eq(expand('qt nqt qtrung'), 'Anh Trung Anh Trung Anh Trung', 'expand')
  },
  {
    name: 'Text: câu thật có viết tắt và thời lượng 2h',
    run: () => {
      const r = parseText('mai 17 00 đi bch với mk ở vh 2h', NOW);
      checkValid(r, textFields({ hour: 17, minute: 0, title: 'đi bóng chuyền với Minh Khôi ở sân Vĩnh Hiệp', dur: 120 }));
    }
  },
  {
    name: 'Text: chưa có ngày nhưng có hạn giờ → hạn hôm nay',
    run: () => {
      const r = parseText('- - - nộp bt hạn 17h', NOW);
      checkValid(r, textFields({ date: null, hour: null, minute: null, title: 'nộp bài tập', deadline: '2026-12-01T17:00' }));
    }
  },
  {
    name: 'Text: hôm nay, chưa có giờ',
    run: () => {
      const r = parseText('hn - - ôn ktpl', NOW);
      checkValid(r, textFields({ date: '2026-12-01', hour: null, minute: null, title: 'ôn Kinh tế pháp luật' }));
    }
  },
  {
    name: 'Text: bỏ phút thì phút = 0',
    run: () => {
      const r = parseText('mai 9 học td', NOW);
      checkValid(r, textFields({ hour: 9, minute: 0, title: 'học thể dục' }));
    }
  },
  {
    name: 'Text: đủ cả thời lượng, ưu tiên, hạn ngày khác và "?"',
    run: () => {
      const r = parseText('mai 9 30 làm bt 2h p2 hạn 3/12 17h ?', NOW);
      checkValid(r, textFields({ title: 'làm bài tập', dur: 120, deadline: '2026-12-03T17:00', untilDone: true }));
      eq(r.needsConfirm, [], 'có thời lượng rồi thì khỏi hỏi');
    }
  },
  {
    name: 'Text: chữ hoa T5 và P1 vẫn nhận',
    run: () => {
      const r = parseText('T5 19 00 học P1', NOW);
      checkValid(r, textFields({ date: '2026-12-03', hour: 19, minute: 0, title: 'học', pri: 1 }));
    }
  },
  {
    name: 'Text sai: ngày 31/2 không có thật',
    run: () => checkError(parseText('31/2 9 00 học', NOW))
  },
  {
    name: 'Text sai: chữ đầu không phải ngày',
    run: () => checkError(parseText('xyz 9 30 học', NOW))
  },
  {
    name: 'Text sai: dòng trống',
    run: () => checkError(parseText('', NOW))
  },
  {
    name: 'Script: hạn chỉ có ngày → hết ngày đó',
    run: () => {
      const r = parseScript('- Nộp bài !5/12', NOW);
      checkValid(r, scriptFields({ title: 'Nộp bài', deadline: '2026-12-05T23:59' }));
    }
  },
  {
    name: 'Script: @daily kèm until',
    run: () => {
      const r = parseScript('- Chạy bộ 30m @daily 6h until 31/12', NOW);
      checkValid(r, scriptFields({ title: 'Chạy bộ', hour: 6, minute: 0, dur: 30,
        repeat: { freq: 'daily', weekday: null, until: '2026-12-31' } }), 'fixed');
    }
  },
  {
    name: 'Script: chữ hoa T5 vẫn nhận',
    run: () => {
      const r = parseScript('- Học 45m @every T5 19h until 15/1', NOW);
      checkValid(r, scriptFields({ title: 'Học', hour: 19, minute: 0, dur: 45,
        repeat: { freq: 'weekly', weekday: 4, until: '2027-01-15' } }), 'fixed');
    }
  },
  {
    name: 'Script sai: until mà không có @every/@daily',
    run: () => checkError(parseScript('- Học until 15/1', NOW))
  },
  {
    name: 'Script sai: ngày 32/12 không có thật',
    run: () => checkError(parseScript('- Học @32/12 9h', NOW))
  },
  {
    name: 'Script sai: @ngày mà thiếu giờ',
    run: () => checkError(parseScript('- Học @5/12', NOW))
  },
  {
    name: 'Script sai: dính liền "-Học" (thiếu dấu cách)',
    run: () => checkError(parseScript('-Học 45m', NOW))
  },
  {
    name: 'Nhiều dòng: dán TKB 10 môn có dòng trống xen giữa → đủ 10 lịch cố định',
    run: () => {
      const tkb = [
        '- Toán 45m @every t2 7h until 15/1 #hoc', '- Văn 45m @every t2 7h50 until 15/1 #hoc', '',
        '- Anh 45m @every t3 7h until 15/1 #hoc', '- Lý 45m @every t3 7h50 until 15/1 #hoc', '   ',
        '- Hóa 45m @every t4 7h until 15/1 #hoc', '- Sinh 45m @every t4 7h50 until 15/1 #hoc',
        '- Sử 45m @every t5 7h until 15/1 #hoc', '- Ktpl 45m @every t5 7h50 until 15/1 #hoc', '',
        '- Cncn 45m @every t6 7h until 15/1 #hoc', '- Td 45m @every t7 15h until 15/1 #hoc',
      ].join('\n');
      const rs = parseScriptLines(tkb, NOW);
      eq(rs.length, 10, 'số nháp');
      eq(rs.filter(r => r.kind === 'fixed' && r.errors.length === 0).length, 10, 'số lịch cố định không lỗi');
    }
  },
  {
    name: 'Nhiều dòng: Text bỏ dòng trống, giữ đúng thứ tự',
    run: () => {
      const rs = parseTextLines('mai 9 00 việc một\n\n  \nmai 10 00 việc hai\r\n', NOW);
      eq(rs.map(r => r.fields.title), ['việc một', 'việc hai'], 'tên các việc');
    }
  }
);

// ---------- Lỗi thật ông gặp ngày 02/12 ----------
tests.push(
  {
    name: 'Lỗi thật: giờ gõ liền 19h30 + "khoảng 2h"',
    run: () => {
      const r = parseText('t6 19h30 đi đcau với mkhoi ở vh khoảng 2h', NOW);
      checkValid(r, textFields({ date: '2026-12-04', hour: 19, minute: 30,
        title: 'đi đánh cầu với Minh Khôi ở sân Vĩnh Hiệp', dur: 120 }));
    }
  },
  {
    name: 'Text: giờ gõ liền dạng 19h và 7:15',
    run: () => {
      checkValid(parseText('mai 19h học', NOW), textFields({ hour: 19, minute: 0, title: 'học' }));
      checkValid(parseText('mai 7:15 học', NOW), textFields({ hour: 7, minute: 15, title: 'học' }));
    }
  },
  {
    name: 'Text: "cỡ 45p" và "tầm 1h" bỏ chữ đệm',
    run: () => {
      checkValid(parseText('mai 9 30 đọc sách cỡ 45p', NOW), textFields({ dur: 45 }));
      checkValid(parseText('mai 9 30 đọc sách tầm 1h p3', NOW), textFields({ dur: 60, pri: 3 }));
    }
  }
);

// ---------- Ngày viết tắt mới (03/12) ----------
tests.push(
  {
    name: 'Text: "hnay" và "hôm nay" = hôm nay',
    run: () => {
      checkValid(parseText('hnay 9 30 đọc sách', NOW), textFields({ date: '2026-12-01' }));
      checkValid(parseText('hôm nay 9 30 đọc sách', NOW), textFields({ date: '2026-12-01' }));
    }
  },
  {
    name: 'Text: "hôm kia" = ngày sau ngày mai',
    run: () => {
      checkValid(parseText('hôm kia 9 30 đọc sách', NOW), textFields({ date: '2026-12-03' }));
    }
  },
  {
    name: 'Text: không ghi ngày thì lấy hôm nay',
    run: () => {
      checkValid(parseText('9 30 đọc sách', NOW), textFields({ date: '2026-12-01' }));
      checkValid(parseText('19h30 đọc sách', NOW), textFields({ date: '2026-12-01', hour: 19, minute: 30 }));
    }
  }
);

// ---------- Chữ chỉ ngày đầy đủ, p4, lệnh sửa/xoá (18/12) ----------
// NOW = thứ Ba 01/12/2026
tests.push(
  {
    name: 'Text: mọi kiểu "hôm nay"',
    run: () => {
      for (const w of ['hn', 'hnay', 'nay', 'hôm nay', 'hom nay', 'bữa nay', 'bua nay', 'hôm ni', 'Hôm Nay'])
        checkValid(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-12-01' }));
    }
  },
  {
    name: 'Text: mai / ngày mai / bữa mai, mốt / ngày mốt / ngày kia, hôm qua',
    run: () => {
      for (const w of ['mai', 'ngày mai', 'ngay mai', 'bữa mai', 'tối mai'])
        checkValid(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-12-02' }));
      for (const w of ['mốt', 'mot', 'ngày mốt', 'bữa mốt', 'hôm kia', 'ngày kia'])
        checkValid(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-12-03' }));
      for (const w of ['hqua', 'hôm qua', 'bữa qua'])
        checkFields(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-11-30' }));
    }
  },
  {
    name: 'Text: thứ viết đủ kiểu (t6, th6, thứ 6, thứ sáu, thu sau)',
    run: () => {
      for (const w of ['t6', 'th6', 'thứ 6', 'thứ sáu', 'Thứ Sáu', 'thu sau', 'thu 6'])
        checkValid(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-12-04' }));
      for (const w of ['cn', 'chủ nhật', 'chu nhat'])
        checkValid(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-12-06' }));
      checkValid(parseText('thứ bảy 9 30 đọc sách', NOW), textFields({ date: '2026-12-05' }));
      checkValid(parseText('thứ tư 9 30 đọc sách', NOW), textFields({ date: '2026-12-02' }));
    }
  },
  {
    name: 'Text: "tuần sau" / "tuần này" sau thứ',
    run: () => {
      checkValid(parseText('thứ 6 tuần sau 9 30 đọc sách', NOW), textFields({ date: '2026-12-11' }));
      checkValid(parseText('t2 tuần sau 9 30 đọc sách', NOW), textFields({ date: '2026-12-07' }));
      checkValid(parseText('t6 tuần này 9 30 đọc sách', NOW), textFields({ date: '2026-12-04' }));
    }
  },
  {
    name: 'Text: ngày 5/12, 5/12/26, 05/12/2026',
    run: () => {
      for (const w of ['ngày 5/12', '5/12', '5/12/26', '05/12/2026'])
        checkValid(parseText(w + ' 9 30 đọc sách', NOW), textFields({ date: '2026-12-05' }));
    }
  },
  {
    name: 'Text + Script: p4 = Thấp (mức thứ 4)',
    run: () => {
      checkValid(parseText('mai 9 30 đọc sách p4', NOW), textFields({ pri: 4 }));
      checkValid(parseScript('- Đọc sách p4', NOW), scriptFields({ pri: 4 }));
    }
  },
  {
    name: 'Script: @mai 9h, @thứ 6 19h, @9h (hôm nay)',
    run: () => {
      checkValid(parseScript('- Đọc sách @mai 9h', NOW), scriptFields({ date: '2026-12-02', hour: 9, minute: 0 }));
      checkValid(parseScript('- Đọc sách @thứ 6 19h', NOW), scriptFields({ date: '2026-12-04', hour: 19, minute: 0 }));
      checkValid(parseScript('- Đọc sách @9h', NOW), scriptFields({ date: '2026-12-01', hour: 9, minute: 0 }));
      checkValid(parseScript('- Đọc sách 1h @every thứ 5 19h', NOW),
        scriptFields({ hour: 19, minute: 0, dur: 60, repeat: { freq: 'weekly', weekday: 4, until: null } }), 'fixed');
    }
  },
  {
    name: 'Lệnh: nhận đúng loại lệnh, dòng thường không phải lệnh',
    run: () => {
      eq(commandOf('xoá Toán').op, 'del', 'xoá');
      eq(commandOf('- xóa Toán').op, 'del', 'xóa có gạch đầu');
      eq(commandOf('dời họp => @9h').op, 'edit', 'dời');
      eq(commandOf('xong bcao').op, 'done', 'xong');
      eq(commandOf('để sau đọc sách').op, 'later', 'để sau');
      eq(commandOf('vt hh = hóa học').op, 'abbr', 'vt');
      eq(commandOf('bỏ vt hh').op, 'unabbr', 'bỏ vt');
      eq(commandOf('- Toán 45m @every t2 7h'), null, 'dòng Script thường');
      eq(commandOf('mai 9 30 đọc sách'), null, 'dòng Text thường');
    }
  },
  {
    name: 'Lệnh: xoá/sửa đọc tên, ngày, phần đổi',
    run: () => {
      const a = parseCommand('xoá Toán @5/12', NOW);
      eq([a.errors, a.cmd.target.title, a.cmd.target.date], [[], 'Toán', '2026-12-05'], 'xoá 1 buổi');
      const b = parseCommand('dời họp nhóm @mai => @t6 19h', NOW);
      eq([b.errors, b.cmd.target.date, b.cmd.patch.fields.date, b.cmd.patch.fields.hour, Object.keys(b.cmd.patch.given).sort()],
        [[], '2026-12-02', '2026-12-04', 19, ['date', 'time']], 'dời');
      const c = parseCommand('sửa Toán => 1h30m until 15/1', NOW);
      eq([c.errors, c.cmd.patch.fields.dur, c.cmd.patch.until], [[], 90, '2027-01-15'], 'sửa thời lượng + until');
      eq(parseCommand('sửa Toán', NOW).errors.length > 0, true, 'sửa thiếu =>');
      const d = parseCommand('vt hh = hóa học', NOW);
      eq([d.cmd.from, d.cmd.to, d.errors], ['hh', 'hóa học', []], 'vt');
    }
  },
  {
    name: 'Lệnh: tìm việc khớp tên (bỏ dấu), lịch lặp, một buổi',
    run: () => {
      const tasks = [
        { id: 'a', title: 'Họp nhóm', date: '2026-12-02', start: 600, done: false, later: false, seriesId: null },
        { id: 'b', title: 'Toán', date: '2026-12-07', start: 420, done: false, later: false, seriesId: 's1' },
        { id: 'c', title: 'Họp nhóm cũ', date: '2026-11-20', start: 600, done: false, later: false, seriesId: null },
      ];
      const series = [{ id: 's1', title: 'Toán', kind: 'week', days: [0] }];
      const f = (line) => findTargets(parseCommand(line, NOW).cmd, tasks, series, '2026-12-01');
      eq(f('xoá hop nhom').tasks.map(t => t.id), ['a'], 'trùng tên, bỏ việc đã qua');
      eq(f('xoá Toán').series.map(x => x.id), ['s1'], 'xoá cả lịch lặp');
      eq(f('xoá Toán @7/12').tasks.map(t => t.id), ['b'], 'một buổi');
      eq(f('xoá họp').fuzzy, true, 'chỉ khớp một phần');
      eq(f('xoá không có').tasks.length, 0, 'không thấy');
    }
  }
);

// ---------- Ghi chú "//" (18/12) ----------
tests.push(
  {
    name: 'Script + Text: phần sau "//" vào ghi chú, tên giữ ngắn',
    run: () => {
      checkValid(parseScript('- Đọc sách 1h @mai 9h // chương 3, ghi ý chính', NOW),
        scriptFields({ date: '2026-12-02', hour: 9, minute: 0, dur: 60, note: 'chương 3, ghi ý chính' }));
      checkValid(parseText('mai 9 30 đọc sách // mang bút', NOW), textFields({ note: 'mang bút' }));
      checkValid(parseScript('- Đọc https://a.vn/x 1h', NOW), scriptFields({ title: 'Đọc https://a.vn/x', dur: 60, note: '' }));
      const c = parseCommand('sửa Toán => // mang máy tính', NOW);
      eq([c.errors, c.cmd.patch.fields.note, c.cmd.patch.given.note], [[], 'mang máy tính', true], 'sửa ghi chú');
      eq(parseCommand('xoá Toán @5/12 // nghỉ', NOW).cmd.target.title, 'Toán', 'xoá bỏ ghi chú');
    }
  }
);
