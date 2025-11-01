// Module cho sự kiện phát quà

// BE-QLDC/models/GiftEvent.js
const mongoose = require('mongoose');

const giftEventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['THUONG_NIEN', 'DAC_BIET'], // Thường niên / Đặc biệt
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  totalSlots: {
    type: Number,
    required: true,
    min: 1
  },
  usedSlots: {
    type: Number,
    default: 0,
    min: 0
  },
  // Điều kiện tham gia (JSON linh hoạt)
  eligibilityCriteria: {
    minAge: { type: Number, default: null },
    maxAge: { type: Number, default: null },
    minPoints: { type: Number, default: null }, // Điểm tích lũy
    minReferrals: { type: Number, default: null }, // Số bạn mời
    residenceStatus: { 
      type: String, 
      enum: ['THUONG_TRU', 'TAM_TRU', 'TAT_CA'],
      default: 'TAT_CA'
    },
    customConditions: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  status: {
    type: String,
    enum: ['MO', 'DONG', 'HET_HAN'], // Mở / Đóng / Hết hạn
    default: 'MO'
  },
  // Tự động gửi thông báo khi tạo
  autoNotify: {
    type: Boolean,
    default: true
  },
  // Lặp lại hàng năm (cho sự kiện thường niên)
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringDay: { type: Number }, // Ngày trong tháng
  recurringMonth: { type: Number }, // Tháng (1-12)
  description: {
    type: String,
    default: ''
  },
  giftDescription: {
    type: String,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index để tìm kiếm nhanh
giftEventSchema.index({ status: 1, startDate: 1 });
giftEventSchema.index({ type: 1, isRecurring: 1 });

// Virtual để check còn slot không
giftEventSchema.virtual('hasAvailableSlots').get(function() {
  return this.usedSlots < this.totalSlots;
});

// Virtual để check còn hiệu lực không
giftEventSchema.virtual('isActive').get(function() {
  const now = new Date();
  return this.status === 'MO' && 
         this.startDate <= now && 
         this.endDate >= now &&
         this.hasAvailableSlots;
});

// Method để check công dân có đủ điều kiện không
giftEventSchema.methods.checkEligibility = function(citizen) {
  const criteria = this.eligibilityCriteria;
  
  // Check độ tuổi
  if (criteria.minAge || criteria.maxAge) {
    const age = citizen.age || calculateAge(citizen.dateOfBirth);
    if (criteria.minAge && age < criteria.minAge) return false;
    if (criteria.maxAge && age > criteria.maxAge) return false;
  }
  
  // Check điểm tích lũy
  if (criteria.minPoints && (!citizen.points || citizen.points < criteria.minPoints)) {
    return false;
  }
  
  // Check số bạn mời
  if (criteria.minReferrals && (!citizen.referrals || citizen.referrals < criteria.minReferrals)) {
    return false;
  }
  
  // Check tình trạng cư trú
  if (criteria.residenceStatus && criteria.residenceStatus !== 'TAT_CA') {
    if (citizen.residenceStatus !== criteria.residenceStatus) {
      return false;
    }
  }
  
  return true;
};

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return 0;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

giftEventSchema.set('toJSON', { virtuals: true });
giftEventSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('GiftEvent', giftEventSchema);