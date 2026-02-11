const express = require('express');
const router = express.Router();
const Device = require('../models/Device');
const Attendance = require('../models/Attendance');

// مكتبة السحب (Pull) من أجهزة ZKTeco و الـ clones
const ZK = require('node-zklib');

// ────────────────────────────────────────────────
// 1. إضافة جهاز جديد
// ────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { name, ip, port = 4370, serialNumber } = req.body;
    if (!name || !ip) {
      return res.status(400).json({ success: false, message: 'الاسم والـ IP مطلوبين' });
    }
    const existing = await Device.findOne({ ip });
    if (existing) {
      return res.status(400).json({ success: false, message: 'هذا الـ IP مسجل مسبقًا' });
    }
    const device = new Device({
      name,
      ip,
      port,
      serialNumber: serialNumber || null,
      status: 'disconnected',
      admsEnabled: false,
      lastConnected: null,
      lastError: null,
      lastPush: null,
      lastSync: null,           // جديد: آخر سحب Pull
    });
    await device.save();
    res.status(201).json({
      success: true,
      message: 'تم إضافة الجهاز بنجاح',
      device,
    });
  } catch (err) {
    console.error('خطأ أثناء إضافة جهاز:', err);
    res.status(500).json({ success: false, message: 'خطأ داخلي في السيرفر' });
  }
});

// ────────────────────────────────────────────────
// 2. جلب كل الأجهزة
// ────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const devices = await Device.find().select('-__v').sort({ name: 1 });
    res.json({ success: true, data: devices });
  } catch (err) {
    console.error('خطأ أثناء جلب الأجهزة:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ' });
  }
});

// ────────────────────────────────────────────────
// 3. اختبار الاتصال (TCP ping على الـ port)
// ────────────────────────────────────────────────
router.post('/test', async (req, res) => {
  const { ip, port = 4370, deviceId } = req.body;
  if (!ip) {
    return res.status(400).json({ success: false, message: 'الـ IP مطلوب' });
  }
  try {
    const net = require('net');
    const client = new net.Socket();
    client.setTimeout(3000);
    client.connect(port, ip, async () => {
      client.destroy();
      if (deviceId) {
        await Device.findByIdAndUpdate(deviceId, {
          status: 'connected',
          lastConnected: new Date(),
          lastError: null,
        });
      }
      return res.json({ success: true, message: 'تم الاتصال بنجاح' });
    });
    client.on('error', async (err) => {
      client.destroy();
      if (deviceId) {
        await Device.findByIdAndUpdate(deviceId, {
          status: 'error',
          lastError: err.message || 'خطأ في الاتصال',
        });
      }
      return res.status(400).json({ success: false, message: `فشل الاتصال: ${err.message}` });
    });
    client.on('timeout', async () => {
      client.destroy();
      if (deviceId) {
        await Device.findByIdAndUpdate(deviceId, {
          status: 'error',
          lastError: 'انتهت مهلة الاتصال (timeout)',
        });
      }
      return res.status(408).json({ success: false, message: 'انتهت مهلة الاتصال' });
    });
  } catch (err) {
    console.error('خطأ غير متوقع أثناء اختبار الاتصال:', err);
    if (deviceId) {
      await Device.findByIdAndUpdate(deviceId, {
        status: 'error',
        lastError: 'خطأ غير متوقع في الاختبار',
      }).catch(() => {});
    }
    res.status(500).json({ success: false, message: 'خطأ في الاختبار' });
  }
});

// ────────────────────────────────────────────────
// 4. حذف جهاز
// ────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const device = await Device.findByIdAndDelete(req.params.id);
    if (!device) {
      return res.status(404).json({ success: false, message: 'الجهاز غير موجود' });
    }
    res.json({ success: true, message: 'تم حذف الجهاز بنجاح' });
  } catch (err) {
    console.error('خطأ أثناء حذف الجهاز:', err);
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء الحذف' });
  }
});

// ────────────────────────────────────────────────
//          ADMS / PUSH Protocol Endpoints (الكود القديم محفوظ كما هو)
// ────────────────────────────────────────────────

router.get('/iclock/getrequest', (req, res) => {
  const sn = req.query.SN || req.query.sn;
  console.log(`[ADMS] جهاز ${sn || 'غير معروف'} طلب getrequest`);
  res.type('text/plain').send('GET OPTION FROM: \nServerVersion=1.0.0\nPushVersion=3.0.0\nErrorDelay=60\nRequestDelay=10\nTransTables=1\nRealtime=1\nTimeoutSec=10\nOK');
});

router.post('/iclock/cdata', express.text({ type: '*/*' }), async (req, res) => {
  const sn = req.query.SN || req.query.sn;
  const table = req.query.table;
  const command = req.query.command;

  console.log(`[ADMS PUSH] من ${sn || 'غير معروف'} | table=${table} | command=${command}`);

  if (!sn) {
    return res.status(400).type('text/plain').send('ERROR: SN parameter missing');
  }

  let device = await Device.findOne({ serialNumber: sn });
  if (!device) {
    const ip = (req.ip || req.connection.remoteAddress || '').replace('::ffff:', '');
    device = await Device.findOne({ ip });
    if (!device) {
      console.warn(`جهاز غير مسجل: SN=${sn}, IP=${req.ip}`);
      return res.type('text/plain').send('ERROR: Device not registered');
    }
    device.serialNumber = sn;
    await device.save();
  }

  if (table === 'ATTLOG' && req.body) {
    const lines = req.body.trim().split('\n');
    const savedLogs = [];

    for (const line of lines) {
      if (!line.trim()) continue;
      const parts = line.split(/\s+/);
      if (parts.length < 4) continue;

      const [pin, dateTimeStr, verified, status, ...rest] = parts;

      try {
        const attendance = new Attendance({
          device: device._id,
          pin: pin,
          timestamp: new Date(dateTimeStr.replace(/\//g, '-')),
          status: parseInt(status) || 0,
          verifiedMode: parseInt(verified) || 0,
          rawData: line,
        });

        await attendance.save();
        savedLogs.push(pin);
      } catch (e) {
        console.error('خطأ في حفظ سجل حضور:', e.message, line);
      }
    }

    device.lastPush = new Date();
    device.lastLogCount = (device.lastLogCount || 0) + savedLogs.length;
    await device.save();

    console.log(`تم حفظ ${savedLogs.length} سجل حضور من ${sn} (Push)`);
  }

  res.type('text/plain').send('OK\n');
});

router.use('/iclock/*', (req, res) => {
  res.status(404).type('text/plain').send('Not Found');
});

// ────────────────────────────────────────────────
//          PULL MODE (الجديد - سحب يدوي + تلقائي)
// ────────────────────────────────────────────────

/**
 * دالة سحب السجلات من جهاز واحد (Pull)
 */
const pullAttendanceFromDevice = async (device) => {
  try {
    const zk = new ZK(device.ip, device.port || 4370, 5000, 0, false, false);

    await zk.connect();
    console.log(`[PULL] متصل بالجهاز: ${device.name} (${device.ip})`);

    const attendances = await zk.getAttendance();
    await zk.disconnect();

    if (!attendances || attendances.length === 0) {
      console.log(`[PULL] لا يوجد سجلات جديدة في ${device.name}`);
      return 0;
    }

    let savedCount = 0;

    for (const att of attendances) {
      try {
        // تجنب التكرار (نفس الـ pin + نفس الـ timestamp)
        const existing = await Attendance.findOne({
          device: device._id,
          pin: att.userId || att.pin,
          timestamp: att.timestamp
        });

        if (existing) continue;

        await new Attendance({
          device: device._id,
          pin: att.userId || att.pin,
          timestamp: att.timestamp,
          status: att.status || 0,
          verifiedMode: att.verified || 0,
          rawData: JSON.stringify(att),
        }).save();

        savedCount++;
      } catch (err) {
        console.error(`خطأ في حفظ سجل من ${device.name}:`, err.message);
      }
    }

    // تحديث آخر سحب
    await Device.findByIdAndUpdate(device._id, {
      lastSync: new Date(),
      status: 'connected',
      lastConnected: new Date(),
      lastError: null
    });

    console.log(`[PULL] تم حفظ ${savedCount} سجل جديد من ${device.name}`);
    return savedCount;

  } catch (err) {
    console.error(`[PULL] فشل السحب من ${device.name}:`, err.message);
    await Device.findByIdAndUpdate(device._id, {
      status: 'error',
      lastError: err.message
    });
    return 0;
  }
};

// ────────────────────────────────────────────────
// سحب يدوي لجهاز معين (من الـ frontend)
// ────────────────────────────────────────────────
router.post('/pull/:id', async (req, res) => {
  try {
    const device = await Device.findById(req.params.id);
    if (!device) {
      return res.status(404).json({ success: false, message: 'الجهاز غير موجود' });
    }

    const count = await pullAttendanceFromDevice(device);

    res.json({
      success: true,
      message: `تم سحب ${count} سجل حضور بنجاح`,
      count
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ────────────────────────────────────────────────
// سحب تلقائي لكل الأجهزة (Polling كل 60 ثانية)
// ────────────────────────────────────────────────
let pollingInterval = null;

const startGlobalPolling = () => {
  if (pollingInterval) return;

  pollingInterval = setInterval(async () => {
    console.log('[PULL] بدء جولة سحب تلقائية...');
    const devices = await Device.find({});

    for (const device of devices) {
      await pullAttendanceFromDevice(device);
      // تأخير بسيط بين كل جهاز عشان ما يحصلش overload
      await new Promise(r => setTimeout(r, 800));
    }
  }, 60000); // كل 60 ثانية

  console.log('[PULL] تم تفعيل السحب التلقائي (كل 60 ثانية)');
};

const stopGlobalPolling = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
    console.log('[PULL] تم إيقاف السحب التلقائي');
  }
};

// تشغيل الـ Polling تلقائيًا عند تحميل الـ route
startGlobalPolling();

// تصدير الـ router
module.exports = router;
