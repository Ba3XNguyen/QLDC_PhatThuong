//Logic sự kiện
// BE-QLDC/services/giftEventService.js
const GiftEvent = require('../models/GiftEvent');
const GiftRegistration = require('../models/GiftRegistration');
const Citizen = require('../models/Citizen');
const notificationService = require('./notificationService');
const auditService = require('./auditLogService');

class GiftEventService {
  // Tạo sự kiện mới
  async createEvent(eventData, userId) {
    try {
      const event = new GiftEvent({
        ...eventData,
        createdBy: userId
      });
      
      await event.save();
      
      // Ghi audit log
      await auditService.log({
        action: 'CREATE_GIFT_EVENT',
        userId,
        resourceType: 'GiftEvent',
        resourceId: event._id,
        newData: event
      });
      
      // Gửi thông báo tự động nếu bật
      if (event.autoNotify) {
        await this.notifyEligibleCitizens(event._id);
      }
      
      return event;
    } catch (error) {
      throw new Error(`Không thể tạo sự kiện: ${error.message}`);
    }
  }

  // Lấy danh sách tất cả sự kiện
  async getAllEvents(filters = {}) {
    try {
      const query = {};
      
      if (filters.status) query.status = filters.status;
      if (filters.type) query.type = filters.type;
      if (filters.isRecurring !== undefined) query.isRecurring = filters.isRecurring;
      
      const events = await GiftEvent.find(query)
        .populate('createdBy', 'username fullName')
        .sort({ createdAt: -1 });
      
      return events;
    } catch (error) {
      throw new Error(`Không thể lấy danh sách sự kiện: ${error.message}`);
    }
  }

  // Lấy chi tiết sự kiện
  async getEventById(eventId) {
    try {
      const event = await GiftEvent.findById(eventId)
        .populate('createdBy', 'username fullName')
        .populate('updatedBy', 'username fullName');
      
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      return event;
    } catch (error) {
      throw new Error(`Không thể lấy thông tin sự kiện: ${error.message}`);
    }
  }

  // Cập nhật sự kiện
  async updateEvent(eventId, updateData, userId) {
    try {
      const event = await GiftEvent.findById(eventId);
      
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      // Check xem có người đăng ký chưa
      const registrationCount = await GiftRegistration.countDocuments({ event: eventId });
      
      if (registrationCount > 0 && event.status !== 'MO') {
        throw new Error('Không thể chỉnh sửa sự kiện đã có người đăng ký hoặc đã kết thúc');
      }
      
      const oldData = event.toObject();
      
      Object.assign(event, updateData);
      event.updatedBy = userId;
      
      await event.save();
      
      // Ghi audit log
      await auditService.log({
        action: 'UPDATE_GIFT_EVENT',
        userId,
        resourceType: 'GiftEvent',
        resourceId: event._id,
        oldData,
        newData: event
      });
      
      return event;
    } catch (error) {
      throw new Error(`Không thể cập nhật sự kiện: ${error.message}`);
    }
  }

  // Đóng sự kiện sớm
  async closeEvent(eventId, userId) {
    try {
      const event = await GiftEvent.findById(eventId);
      
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      const oldStatus = event.status;
      event.status = 'DONG';
      event.updatedBy = userId;
      
      await event.save();
      
      // Ghi audit log
      await auditService.log({
        action: 'CLOSE_GIFT_EVENT',
        userId,
        resourceType: 'GiftEvent',
        resourceId: event._id,
        oldData: { status: oldStatus },
        newData: { status: 'DONG' }
      });
      
      return event;
    } catch (error) {
      throw new Error(`Không thể đóng sự kiện: ${error.message}`);
    }
  }

  // Xóa sự kiện
  async deleteEvent(eventId, userId) {
    try {
      const event = await GiftEvent.findById(eventId);
      
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      // Check xem có người đăng ký chưa
      const registrationCount = await GiftRegistration.countDocuments({ event: eventId });
      
      if (registrationCount > 0) {
        throw new Error('Không thể xóa sự kiện đã có người đăng ký');
      }
      
      await GiftEvent.findByIdAndDelete(eventId);
      
      // Ghi audit log
      await auditService.log({
        action: 'DELETE_GIFT_EVENT',
        userId,
        resourceType: 'GiftEvent',
        resourceId: eventId,
        oldData: event
      });
      
      return { message: 'Xóa sự kiện thành công' };
    } catch (error) {
      throw new Error(`Không thể xóa sự kiện: ${error.message}`);
    }
  }

  // Lấy danh sách đăng ký của sự kiện
  async getEventRegistrations(eventId, filters = {}) {
    try {
      const query = { event: eventId };
      
      if (filters.status) query.status = filters.status;
      
      const registrations = await GiftRegistration.find(query)
        .populate('citizen', 'fullName idCard dateOfBirth phone residenceStatus')
        .populate('user', 'username')
        .sort({ registrationDate: -1 });
      
      return registrations;
    } catch (error) {
      throw new Error(`Không thể lấy danh sách đăng ký: ${error.message}`);
    }
  }

  // Đánh dấu đã phát quà
  async markAsReceived(registrationId, userId) {
    try {
      const registration = await GiftRegistration.findById(registrationId);
      
      if (!registration) {
        throw new Error('Không tìm thấy đăng ký');
      }
      
      if (registration.status === 'DA_NHAN_QUA') {
        throw new Error('Đã phát quà cho người này rồi');
      }
      
      const oldData = registration.toObject();
      
      registration.status = 'DA_NHAN_QUA';
      registration.receivedDate = new Date();
      
      await registration.save();
      
      // Ghi audit log
      await auditService.log({
        action: 'MARK_GIFT_RECEIVED',
        userId,
        resourceType: 'GiftRegistration',
        resourceId: registration._id,
        oldData,
        newData: registration
      });
      
      return registration;
    } catch (error) {
      throw new Error(`Không thể đánh dấu đã phát quà: ${error.message}`);
    }
  }

  // Gửi thông báo cho công dân đủ điều kiện
  async notifyEligibleCitizens(eventId) {
    try {
      const event = await GiftEvent.findById(eventId);
      
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      const citizens = await Citizen.find().populate('user');
      
      for (const citizen of citizens) {
        if (event.checkEligibility(citizen) && citizen.user) {
          await notificationService.create({
            userId: citizen.user._id,
            title: `Sự kiện phát quà mới: ${event.name}`,
            message: `Bạn đủ điều kiện tham gia sự kiện "${event.name}". Hãy đăng ký ngay để nhận quà!`,
            type: 'GIFT_EVENT',
            relatedId: event._id
          });
        }
      }
      
      return { message: 'Đã gửi thông báo thành công' };
    } catch (error) {
      console.error('Error notifying citizens:', error);
      throw new Error(`Không thể gửi thông báo: ${error.message}`);
    }
  }

  // Thống kê sự kiện
  async getEventStats(eventId) {
    try {
      const event = await GiftEvent.findById(eventId);
      
      if (!event) {
        throw new Error('Không tìm thấy sự kiện');
      }
      
      const totalRegistrations = await GiftRegistration.countDocuments({ event: eventId });
      const receivedCount = await GiftRegistration.countDocuments({ 
        event: eventId, 
        status: 'DA_NHAN_QUA' 
      });
      const pendingCount = await GiftRegistration.countDocuments({ 
        event: eventId, 
        status: 'DA_DUYET' 
      });
      
      return {
        eventName: event.name,
        totalSlots: event.totalSlots,
        usedSlots: event.usedSlots,
        availableSlots: event.totalSlots - event.usedSlots,
        totalRegistrations,
        receivedCount,
        pendingCount,
        completionRate: totalRegistrations > 0 ? (receivedCount / totalRegistrations * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new Error(`Không thể lấy thống kê: ${error.message}`);
    }
  }
}

module.exports = new GiftEventService();