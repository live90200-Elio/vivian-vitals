/**
 * Vivian 心肺監測 — Google Apps Script Web App
 *
 * 部署步驟：見「部署指南.md」
 * 試算表欄位：日期 / 時間 / 心跳/分 / 呼吸/分 / 備註
 */

const SHEET_NAME = 'vivian 心肺監測';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet_();
    sheet.appendRow([
      body.date  || '',
      body.time  || '',
      body.hr    || '',
      body.rr    || '',
      body.note  || '',
    ]);
    return jsonOut_({ ok: true });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  try {
    const sheet = getOrCreateSheet_();
    const values = sheet.getDataRange().getValues();
    const [header, ...rows] = values;
    const data = rows.map(r => ({
      date: r[0], time: r[1], hr: r[2], rr: r[3], note: r[4],
    }));
    return jsonOut_({ ok: true, data });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['日期', '時間', '心跳/分', '呼吸/分', '備註']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
