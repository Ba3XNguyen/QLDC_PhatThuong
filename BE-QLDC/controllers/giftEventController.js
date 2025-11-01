// BE-QLDC/controllers/giftEventController.js
const giftEventService = require('../services/giftEventService');
const giftRegistrationService = require('../services/giftRegistrationService');

class GiftEventController {
  // [POST] /api/gift-events - Tạo sự kiện mới (TO_TRUONG)
  async createEvent(req, res) {
    try {
      const event = await giftEventService.createEvent(req.body, req.user.id);
      res.status(201).json({
        success: true,
        message: 'Tạo sự kiện thành công',
        data: event
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [GET] /api/gift-events - Lấy danh sách sự kiện
  async getAllEvents(req, res) {
    try {
      const { status, type, isRecurring } = req.query;
      const filters = {};
      
      if (status) filters.status = status;
      if (type) filters.type = type;
      if (isRecurring !== undefined) filters.isRecurring = isRecurring === 'true';
      
      const events = await giftEventService.getAllEvents(filters);
      res.json({
        success: true,
        data: events
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [GET] /api/gift-events/:id - Lấy chi tiết sự kiện
  async getEventById(req, res) {
    try {
      const event = await giftEventService.getEventById(req.params.id);
      res.json({
        success: true,
        data: event
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  // [PATCH] /api/gift-events/:id - Cập nhật sự kiện (TO_TRUONG)
  async updateEvent(req, res) {
    try {
      const event = await giftEventService.updateEvent(
        req.params.id,
        req.body,
        req.user.id
      );
      res.json({
        success: true,
        message: 'Cập nhật sự kiện thành công',
        data: event
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [POST] /api/gift-events/:id/close - Đóng sự kiện sớm (TO_TRUONG)
  async closeEvent(req, res) {
    try {
      const event = await giftEventService.closeEvent(req.params.id, req.user.id);
      res.json({
        success: true,
        message: 'Đóng sự kiện thành công',
        data: event
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [DELETE] /api/gift-events/:id - Xóa sự kiện (TO_TRUONG)
  async deleteEvent(req, res) {
    try {
      const result = await giftEventService.deleteEvent(req.params.id, req.user.id);
      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [GET] /api/gift-events/:id/registrations - Danh sách đăng ký của sự kiện (TO_TRUONG)
  async getEventRegistrations(req, res) {
    try {
      const { status } = req.query;
      const filters = {};
      if (status) filters.status = status;
      
      const registrations = await giftEventService.getEventRegistrations(
        req.params.id,
        filters
      );
      res.json({
        success: true,
        data: registrations
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [GET] /api/gift-events/:id/stats - Thống kê sự kiện (TO_TRUONG)
  async getEventStats(req, res) {
    try {
      const stats = await giftEventService.getEventStats(req.params.id);
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [POST] /api/gift-events/:id/notify - Gửi thông báo cho công dân (TO_TRUONG)
  async notifyEligibleCitizens(req, res) {
    try {
      const result = await giftEventService.notifyEligibleCitizens(req.params.id);
      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [GET] /api/gift-events/:id/export - Xuất danh sách đăng ký (TO_TRUONG)
  async exportRegistrations(req, res) {
    try {
      const data = await giftRegistrationService.exportRegistrations(req.params.id);
      res.json({
        success: true,
        data
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [POST] /api/gift-registrations/:id/mark-received - Đánh dấu đã nhận quà (TO_TRUONG)
  async markAsReceived(req, res) {
    try {
      const registration = await giftEventService.markAsReceived(
        req.params.id,
        req.user.id
      );
      res.json({
        success: true,
        message: 'Đánh dấu đã phát quà thành công',
        data: registration
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [POST] /api/gift-events/:id/register - Công dân đăng ký nhận quà (CONG_DAN)
  async registerForEvent(req, res) {
    try {
      const registration = await giftRegistrationService.registerForEvent(
        req.params.id,
        req.user.id
      );
      res.status(201).json({
        success: true,
        message: 'Đăng ký nhận quà thành công',
        data: registration
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [GET] /api/gift-registrations/my - Lấy danh sách đăng ký của tôi (CONG_DAN)
  async getMyRegistrations(req, res) {
    try {
      const registrations = await giftRegistrationService.getMyRegistrations(req.user.id);
      res.json({
        success: true,
        data: registrations
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // [DELETE] /api/gift-registrations/:id - Hủy đăng ký (CONG_DAN)
  async cancelRegistration(req, res) {
    try {
      const result = await giftRegistrationService.cancelRegistration(
        req.params.id,
        req.user.id
      );
      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = new GiftEventController();