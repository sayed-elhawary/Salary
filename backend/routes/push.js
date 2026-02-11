const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance'); // افترض عندك مودل للحضور

// الجهاز بيجي يسأل عن أوامر
router.get('/iclock/getrequest', (req, res) => {
  const sn = req.query.SN;           // Serial Number للجهاز
  console.log(`جهاز ${sn} طلب أوامر`);

  // لو عايز تبعت أمر للجهاز (مثلاً sync users)
  // حاليًا نرد بس OK عشان يفضل يبعت
  res.set('Content-Type', 'text/plain');
  res.send('GETOPTION FROM: ' + sn + '\nPushVersion=HTTP/1.1\nServerVersion=3.0.0\nErrorDelay=60\nRequestDelay=10\n\n');
  // أو حتى بس: res.send('OK');
});

// الجهاز بيبعت سجل حضور جديد
router.post('/iclock/cdata', async (req, res) => {
  try {
    const sn = req.query.SN;
    const table = req.query.table;     // غالبًا ATTLOG

    // البيانات بتيجي plain text، سطر سطر
    const data = req.body.toString();  // أو req.body إذا parsed كـ text

    console.log(`بيانات وصلت من ${sn}:\n`, data);

    // مثال: parse السطور (كل سطر = attendance record)
    const lines = data.trim().split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;

      // تنسيق شائع: UserID, VerifyType, DateTime, ...
      const parts = line.split('\t');
      if (parts.length < 4) continue;

      const [userPin, verifyMode, , timestampStr] = parts;

      // حفظ في الداتابيز
      await Attendance.create({
        employeePin: userPin,
        verifyMode: parseInt(verifyMode),
        timestamp: new Date(timestampStr),
        deviceSN: sn,
        ip: req.ip,
        rawData: line,
      });
    }

    res.set('Content-Type', 'text/plain');
    res.send('OK\n');
  } catch (err) {
    console.error(err);
    res.status(500).send('ERROR');
  }
});

module.exports = router;
