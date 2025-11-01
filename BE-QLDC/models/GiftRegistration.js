//MOdule cho phép đăng ký nhận quà
// BE-QLDC/models/GiftRegistration.js
const mongoose = require('mongoose');

const giftRegistrationSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GiftEvent',
    required: true
  },
  citizen: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Citizen',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['CHO_DUYET', 'DA_DUYET', 'DA_NHAN_QUA', 'TU_CHOI'],
    default: 'DA_DUYET' // Tự động duyệt nếu đủ điều kiện
  },
  receivedDate: {
    type: Date,
    default: null
  },
  notes: {
    type: String,
    default: ''
  },
  rejectionReason: {
    type: String,
    default: ''
  },
  // Thông tin snapshot tại thời điểm đăng ký (để audit)
  citizenSnapshot: {
    fullName: String,
    idCard: String,
    age: Number,
    residenceStatus: String
  }
}, {
  timestamps: true
});

// Index để tránh đăng ký trùng
giftRegistrationSchema.index({ event: 1, citizen: 1 }, { unique: true });
giftRegistrationSchema.index({ event: 1, status: 1 });
giftRegistrationSchema.index({ citizen: 1, registrationDate: -1 });

// Pre-save để lưu snapshot
giftRegistrationSchema.pre('save', async function(next) {
  if (this.isNew && this.citizen) {
    try {
      const Citizen = mongoose.model('Citizen');
      const citizen = await Citizen.findById(this.citizen);
      if (citizen) {
        this.citizenSnapshot = {
          fullName: citizen.fullName,
          idCard: citizen.idCard,
          age: citizen.age || 0,
          residenceStatus: citizen.residenceStatus
        };
      }
    } catch (error) {
      console.error('Error saving citizen snapshot:', error);
    }
  }
  next();
});

module.exports = mongoose.model('GiftRegistration', giftRegistrationSchema);