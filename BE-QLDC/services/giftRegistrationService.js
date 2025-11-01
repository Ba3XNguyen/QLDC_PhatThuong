// Logic đăng ký nhận quà
// BE-QLDC/services/giftRegistrationService.js
const GiftEvent = require('../models/GiftEvent');
const GiftRegistration = require('../models/GiftRegistration');
const Citizen = require('../models/Citizen');
const User = require('../models/User');
const notificationService = require('./notificationService');
const auditService = require('./auditLogService');

class GiftRegistrationService {
  // Công dân đăng ký nhận quà
  async registerForEvent(eventId, userId) {
    try {
      // Lấy thông tin user và citizen
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('Không tìm thấy người dùng');
      }
      
      const citizen = await Citizen.findOne({ user: userId });
      if (!citizen) {
        throw new Error('Không tìm thấy thông tin nhân khẩu');
      }
      
      // Lấy thông tin sự kiện
      const event = await GiftEvent.findById(eventId);
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      // Kiểm tra trạng thái sự kiện
      if (event.status !== 'MO') {
        throw new Error('Sự kiện đã đóng hoặc hết hạn');
      }
      
      // Kiểm tra thời gian
      const now = new Date();
      if (now < event.startDate) {
        throw new Error('Sự kiện chưa bắt đầu');
      }
      if (now > event.endDate) {
        throw new Error('Sự kiện đã kết thúc');
      }
      
      // Kiểm tra slot
      if (!event.hasAvailableSlots) {
        throw new Error('Sự kiện đã hết slot');
      }
      
      // Kiểm tra đã đăng ký chưa
      const existingRegistration = await GiftRegistration.findOne({
        event: eventId,
        citizen: citizen._id
      });
      
      if (existingRegistration) {
        throw new Error('Bạn đã đăng ký sự kiện này rồi');
      }
      
      // Kiểm tra điều kiện tham gia
      if (!event.checkEligibility(citizen)) {
        throw new Error('Bạn không đủ điều kiện tham gia sự kiện này');
      }
      
      // Tạo đăng ký mới
      const registration = new GiftRegistration({
        event: eventId,
        citizen: citizen._id,
        user: userId,
        status: 'DA_DUYET' // Tự động duyệt
      });
      
      await registration.save();
      
      // Cập nhật số slot đã dùng
      event.usedSlots += 1;
      await event.save();
      
      // Ghi audit log
      await auditService.log({
        action: 'REGISTER_GIFT_EVENT',
        userId,
        resourceType: 'GiftRegistration',
        resourceId: registration._id,
        newData: registration
      });
      
      // Gửi thông báo cho tổ trưởng
      const leaders = await User.find({ role: 'TO_TRUONG' });
      for (const leader of leaders) {
        await notificationService.create({
          userId: leader._id,
          title: 'Có người đăng ký sự kiện mới',
          message: `${citizen.fullName} đã đăng ký tham gia sự kiện "${event.name}"`,
          type: 'GIFT_REGISTRATION',
          relatedId: registration._id
        });
      }
      
      // Gửi thông báo xác nhận cho công dân
      await notificationService.create({
        userId,
        title: 'Đăng ký sự kiện thành công',
        message: `Bạn đã đăng ký thành công sự kiện "${event.name}". Vui lòng đến nhận quà trong thời gian sự kiện.`,
        type: 'GIFT_REGISTRATION',
        relatedId: registration._id
      });
      
      return registration;
    } catch (error) {
      throw new Error(`Không thể đăng ký: ${error.message}`);
    }
  }

  // Lấy danh sách đăng ký của công dân
  async getMyRegistrations(userId) {
    try {
      const citizen = await Citizen.findOne({ user: userId });
      
      if (!citizen) {
        return [];
      }
      
      const registrations = await GiftRegistration.find({ citizen: citizen._id })
        .populate('event')
        .sort({ registrationDate: -1 });
      
      return registrations;
    } catch (error) {
      throw new Error(`Không thể lấy danh sách đăng ký: ${error.message}`);
    }
  }

  // Hủy đăng ký
  async cancelRegistration(registrationId, userId) {
    try {
      const registration = await GiftRegistration.findById(registrationId)
        .populate('citizen');
      
      if (!registration) {
        throw new Error('Không tìm thấy đăng ký');
      }
      
      // Kiểm tra quyền (chỉ người đăng ký mới được hủy)
      if (registration.user.toString() !== userId) {
        throw new Error('Bạn không có quyền hủy đăng ký này');
      }
      
      // Không cho hủy nếu đã nhận quà
      if (registration.status === 'DA_NHAN_QUA') {
        throw new Error('Không thể hủy vì đã nhận quà');
      }
      
      const event = await GiftEvent.findById(registration.event);
      
      // Giảm số slot đã dùng
      if (event) {
        event.usedSlots = Math.max(0, event.usedSlots - 1);
        await event.save();
      }
      
      await GiftRegistration.findByIdAndDelete(registrationId);
      
      // Ghi audit log
      await auditService.log({
        action: 'CANCEL_GIFT_REGISTRATION',
        userId,
        resourceType: 'GiftRegistration',
        resourceId: registrationId,
        oldData: registration
      });
      
      return { message: 'Hủy đăng ký thành công' };
    } catch (error) {
      throw new Error(`Không thể hủy đăng ký: ${error.message}`);
    }
  }

  // Xuất danh sách đăng ký (cho tổ trưởng)
  async exportRegistrations(eventId) {
    try {
      const registrations = await GiftRegistration.find({ event: eventId })
        .populate('citizen', 'fullName idCard phone dateOfBirth')
        .populate('event', 'name')
        .sort({ registrationDate: 1 });
      
      // Format data để export (CSV hoặc Excel)
      const exportData = registrations.map((reg, index) => ({
        STT: index + 1,
        'Họ và tên': reg.citizenSnapshot?.fullName || reg.citizen?.fullName || '',
        'CMND/CCCD': reg.citizenSnapshot?.idCard || reg.citizen?.idCard || '',
        'Số điện thoại': reg.citizen?.phone || '',
        'Ngày đăng ký': new Date(reg.registrationDate).toLocaleString('vi-VN'),
        'Trạng thái': this.getStatusText(reg.status),
        'Ngày nhận quà': reg.receivedDate ? new Date(reg.receivedDate).toLocaleString('vi-VN') : '',
        'Ghi chú': reg.notes || ''
      }));
      
      return exportData;
    } catch (error) {
      throw new Error(`Không thể xuất danh sách: ${error.message}`);
    }
  }

  // Helper: Chuyển đổi status sang text tiếng Việt
  getStatusText(status) {
    const statusMap = {
      'CHO_DUYET': 'Chờ duyệt',
      'DA_DUYET': 'Đã duyệt',
      'DA_NHAN_QUA': 'Đã nhận quà',
      'TU_CHOI': 'Từ chối'
    };
    return statusMap[status] || status;
  }
}

module.exports = new GiftRegistrationService();