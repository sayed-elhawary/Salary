const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  ip: { type: String, required: true, trim: true },
  port: { type: Number, default: 4370 },
  status: { 
    type: String, 
    enum: ['connected', 'disconnected', 'error'], 
    default: 'disconnected' 
  },
  lastConnected: { type: Date },
  lastError: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Device', deviceSchema);
