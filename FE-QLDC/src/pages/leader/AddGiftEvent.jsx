// FE-QLDC/src/pages/leader/AddGiftEvent.jsx
import { useState, useEffect } from 'react';
import { 
  Card, Form, Input, DatePicker, InputNumber, Select, 
  Switch, Button, Space, message, Divider 
} from 'antd';
import { GiftOutlined, SaveOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import dayjs from 'dayjs';

const { TextArea } = Input;
const { RangePicker } = DatePicker;
const { Option } = Select;

const AddGiftEvent = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);

  useEffect(() => {
    if (id) {
      fetchEventDetails();
    }
  }, [id]);

  const fetchEventDetails = async () => {
    try {
      const response = await axios.get(
        `http://localhost:3000/api/gift-events/${id}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      const event = response.data.data;
      form.setFieldsValue({
        ...event,
        dateRange: [dayjs(event.startDate), dayjs(event.endDate)],
        'eligibilityCriteria.minAge': event.eligibilityCriteria?.minAge,
        'eligibilityCriteria.maxAge': event.eligibilityCriteria?.maxAge,
        'eligibilityCriteria.minPoints': event.eligibilityCriteria?.minPoints,
        'eligibilityCriteria.minReferrals': event.eligibilityCriteria?.minReferrals,
        'eligibilityCriteria.residenceStatus': event.eligibilityCriteria?.residenceStatus || 'TAT_CA',
      });
      setIsRecurring(event.isRecurring);
    } catch (error) {
      message.error('Không thể tải thông tin sự kiện');
    }
  };

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const [startDate, endDate] = values.dateRange;
      
      const payload = {
        name: values.name,
        type: values.type,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        totalSlots: values.totalSlots,
        description: values.description || '',
        giftDescription: values.giftDescription || '',
        autoNotify: values.autoNotify !== false,
        isRecurring: values.isRecurring || false,
        recurringDay: values.recurringDay || null,
        recurringMonth: values.recurringMonth || null,
        eligibilityCriteria: {
          minAge: values['eligibilityCriteria.minAge'] || null,
          maxAge: values['eligibilityCriteria.maxAge'] || null,
          minPoints: values['eligibilityCriteria.minPoints'] || null,
          minReferrals: values['eligibilityCriteria.minReferrals'] || null,
          residenceStatus: values['eligibilityCriteria.residenceStatus'] || 'TAT_CA'
        }
      };

      if (id) {
        await axios.patch(
          `http://localhost:3000/api/gift-events/${id}`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
        message.success('Cập nhật sự kiện thành công');
      } else {
        await axios.post(
          'http://localhost:3000/api/gift-events',
          payload,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
        message.success('Tạo sự kiện thành công');
      }
      
      navigate('/leader/gift-events');
    } catch (error) {
      message.error(error.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <Card
        title={
          <Space>
            <GiftOutlined style={{ fontSize: 24 }} />
            <span style={{ fontSize: 20, fontWeight: 'bold' }}>
              {id ? 'Chỉnh sửa Sự kiện' : 'Tạo Sự kiện Phát quà Mới'}
            </span>
          </Space>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{
            type: 'THUONG_NIEN',
            autoNotify: true,
            isRecurring: false,
            'eligibilityCriteria.residenceStatus': 'TAT_CA'
          }}
        >
          <Divider orientation="left">Thông tin cơ bản</Divider>

          <Form.Item
            label="Tên sự kiện"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên sự kiện' }]}
          >
            <Input placeholder="VD: Phát quà Tết Nguyên Đán 2025" />
          </Form.Item>

          <Space style={{ width: '100%' }} size="large">
            <Form.Item
              label="Loại sự kiện"
              name="type"
              rules={[{ required: true }]}
            >
              <Select style={{ width: 200 }}>
                <Option value="THUONG_NIEN">Thường niên</Option>
                <Option value="DAC_BIET">Đặc biệt</Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="Số slot"
              name="totalSlots"
              rules={[{ required: true, message: 'Vui lòng nhập số slot' }]}
            >
              <InputNumber min={1} style={{ width: 150 }} placeholder="100" />
            </Form.Item>
          </Space>

          <Form.Item
            label="Thời gian diễn ra"
            name="dateRange"
            rules={[{ required: true, message: 'Vui lòng chọn thời gian' }]}
          >
            <RangePicker 
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              placeholder={['Ngày bắt đầu', 'Ngày kết thúc']}
            />
          </Form.Item>

          <Form.Item label="Mô tả sự kiện" name="description">
            <TextArea rows={3} placeholder="Mô tả chi tiết về sự kiện..." />
          </Form.Item>

          <Form.Item label="Mô tả quà tặng" name="giftDescription">
            <TextArea rows={2} placeholder="VD: Gạo 5kg, dầu ăn 1L, mì tôm 5 gói..." />
          </Form.Item>

          <Divider orientation="left">Điều kiện tham gia</Divider>

          <Space style={{ width: '100%' }} size="large" wrap>
            <Form.Item label="Độ tuổi tối thiểu" name="eligibilityCriteria.minAge">
              <InputNumber min={0} max={150} placeholder="VD: 18" />
            </Form.Item>

            <Form.Item label="Độ tuổi tối đa" name="eligibilityCriteria.maxAge">
              <InputNumber min={0} max={150} placeholder="VD: 60" />
            </Form.Item>

            <Form.Item label="Điểm tích lũy tối thiểu" name="eligibilityCriteria.minPoints">
              <InputNumber min={0} placeholder="VD: 100" />
            </Form.Item>

            <Form.Item label="Số bạn mời tối thiểu" name="eligibilityCriteria.minReferrals">
              <InputNumber min={0} placeholder="VD: 3" />
            </Form.Item>
          </Space>

          <Form.Item
            label="Tình trạng cư trú"
            name="eligibilityCriteria.residenceStatus"
          >
            <Select style={{ width: 200 }}>
              <Option value="TAT_CA">Tất cả</Option>
              <Option value="THUONG_TRU">Thường trú</Option>
              <Option value="TAM_TRU">Tạm trú</Option>
            </Select>
          </Form.Item>

          <Divider orientation="left">Cài đặt</Divider>

          <Form.Item
            label="Tự động gửi thông báo cho công dân khi tạo sự kiện"
            name="autoNotify"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            label="Lặp lại hàng năm (cho sự kiện thường niên)"
            name="isRecurring"
            valuePropName="checked"
          >
            <Switch onChange={setIsRecurring} />
          </Form.Item>

          {isRecurring && (
            <Space style={{ width: '100%' }} size="large">
              <Form.Item
                label="Ngày lặp lại (1-31)"
                name="recurringDay"
                rules={[
                  { required: isRecurring, message: 'Vui lòng nhập ngày' },
                  { type: 'number', min: 1, max: 31, message: 'Ngày phải từ 1-31' }
                ]}
              >
                <InputNumber min={1} max={31} placeholder="1" />
              </Form.Item>

              <Form.Item
                label="Tháng lặp lại (1-12)"
                name="recurringMonth"
                rules={[
                  { required: isRecurring, message: 'Vui lòng nhập tháng' },
                  { type: 'number', min: 1, max: 12, message: 'Tháng phải từ 1-12' }
                ]}
              >
                <InputNumber min={1} max={12} placeholder="1" />
              </Form.Item>
            </Space>
          )}

          <Divider />

          <Form.Item>
            <Space>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={loading}
                size="large"
              >
                {id ? 'Cập nhật' : 'Tạo sự kiện'}
              </Button>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/leader/gift-events')}
                size="large"
              >
                Quay lại
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default AddGiftEvent;