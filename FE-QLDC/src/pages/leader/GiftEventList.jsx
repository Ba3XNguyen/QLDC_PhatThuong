// FE-QLDC/src/pages/leader/GiftEventList.jsx
import { useState, useEffect } from 'react';
import { 
  Card, Table, Button, Input, Select, Space, Tag, Progress, 
  Modal, message, Tooltip 
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  EyeOutlined,
  LockOutlined,
  DeleteOutlined,
  FileExcelOutlined,
  GiftOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const { Option } = Select;

const GiftEventList = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  useEffect(() => {
    fetchEvents();
  }, [filterStatus, filterType]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'ALL') params.status = filterStatus;
      if (filterType !== 'ALL') params.type = filterType;

      const response = await axios.get('http://localhost:3000/api/gift-events', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      setEvents(response.data.data || []);
    } catch (error) {
      message.error('Không thể tải danh sách sự kiện');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseEvent = async (eventId) => {
    Modal.confirm({
      title: 'Đóng sự kiện',
      content: 'Bạn có chắc muốn đóng sự kiện này không?',
      okText: 'Đóng',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await axios.post(
            `http://localhost:3000/api/gift-events/${eventId}/close`,
            {},
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`
              }
            }
          );
          message.success('Đóng sự kiện thành công');
          fetchEvents();
        } catch (error) {
          message.error('Không thể đóng sự kiện');
        }
      }
    });
  };

  const handleDeleteEvent = async (eventId) => {
    Modal.confirm({
      title: 'Xóa sự kiện',
      content: 'Bạn có chắc muốn xóa sự kiện này không? Hành động này không thể hoàn tác!',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await axios.delete(
            `http://localhost:3000/api/gift-events/${eventId}`,
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`
              }
            }
          );
          message.success('Xóa sự kiện thành công');
          fetchEvents();
        } catch (error) {
          message.error(error.response?.data?.message || 'Không thể xóa sự kiện');
        }
      }
    });
  };

  const getStatusTag = (status) => {
    const statusConfig = {
      MO: { color: 'green', text: 'Đang mở' },
      DONG: { color: 'default', text: 'Đã đóng' },
      HET_HAN: { color: 'red', text: 'Hết hạn' }
    };
    const config = statusConfig[status] || statusConfig.DONG;
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const getTypeTag = (type) => {
    return type === 'THUONG_NIEN' 
      ? <Tag color="blue">Thường niên</Tag>
      : <Tag color="purple">Đặc biệt</Tag>;
  };

  const columns = [
    {
      title: 'Tên sự kiện',
      dataIndex: 'name',
      key: 'name',
      filteredValue: [searchTerm],
      onFilter: (value, record) => 
        record.name.toLowerCase().includes(value.toLowerCase()),
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{text}</div>
          <Space size="small" style={{ marginTop: 4 }}>
            {getStatusTag(record.status)}
            {getTypeTag(record.type)}
          </Space>
        </div>
      )
    },
    {
      title: 'Thời gian',
      key: 'time',
      width: 200,
      render: (_, record) => (
        <div>
          <div>Từ: {new Date(record.startDate).toLocaleDateString('vi-VN')}</div>
          <div>Đến: {new Date(record.endDate).toLocaleDateString('vi-VN')}</div>
        </div>
      )
    },
    {
      title: 'Slot',
      key: 'slots',
      width: 200,
      render: (_, record) => {
        const percent = Math.round((record.usedSlots / record.totalSlots) * 100);
        return (
          <div>
            <div style={{ marginBottom: 4 }}>
              {record.usedSlots} / {record.totalSlots}
            </div>
            <Progress 
              percent={percent} 
              size="small"
              status={percent === 100 ? 'exception' : 'active'}
            />
          </div>
        );
      }
    },
    {
      title: 'Hành động',
      key: 'actions',
      width: 250,
      render: (_, record) => (
        <Space size="small" wrap>
          <Tooltip title="Xem đăng ký">
            <Button
              type="link"
              icon={<EyeOutlined />}
              onClick={() => navigate(`/leader/gift-events/${record._id}/registrations`)}
            >
              Đăng ký ({record.usedSlots})
            </Button>
          </Tooltip>

          {record.status !== 'DONG' && record.status !== 'HET_HAN' && (
            <>
              <Tooltip title="Chỉnh sửa">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => navigate(`/leader/gift-events/${record._id}/edit`)}
                />
              </Tooltip>
              <Tooltip title="Đóng sớm">
                <Button
                  type="text"
                  icon={<LockOutlined />}
                  onClick={() => handleCloseEvent(record._id)}
                />
              </Tooltip>
            </>
          )}

          {record.usedSlots === 0 && (
            <Tooltip title="Xóa">
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDeleteEvent(record._id)}
              />
            </Tooltip>
          )}

          <Tooltip title="Xuất Excel">
            <Button
              type="text"
              icon={<FileExcelOutlined />}
              onClick={() => window.open(`http://localhost:3000/api/gift-events/${record._id}/export`, '_blank')}
            />
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card
        title={
          <Space>
            <GiftOutlined style={{ fontSize: 24 }} />
            <span style={{ fontSize: 20, fontWeight: 'bold' }}>
              Quản lý Sự kiện Phát quà
            </span>
          </Space>
        }
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/leader/gift-events/add')}
          >
            Tạo sự kiện mới
          </Button>
        }
      >
        <Space style={{ marginBottom: 16, width: '100%' }} direction="vertical" size="middle">
          <Space wrap>
            <Input
              placeholder="Tìm kiếm theo tên sự kiện..."
              prefix={<SearchOutlined />}
              style={{ width: 300 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              allowClear
            />
            <Select
              value={filterStatus}
              onChange={setFilterStatus}
              style={{ width: 150 }}
            >
              <Option value="ALL">Tất cả trạng thái</Option>
              <Option value="MO">Đang mở</Option>
              <Option value="DONG">Đã đóng</Option>
              <Option value="HET_HAN">Hết hạn</Option>
            </Select>
            <Select
              value={filterType}
              onChange={setFilterType}
              style={{ width: 150 }}
            >
              <Option value="ALL">Tất cả loại</Option>
              <Option value="THUONG_NIEN">Thường niên</Option>
              <Option value="DAC_BIET">Đặc biệt</Option>
            </Select>
          </Space>
        </Space>

        <Table
          columns={columns}
          dataSource={events}
          loading={loading}
          rowKey="_id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Tổng số ${total} sự kiện`
          }}
        />
      </Card>
    </div>
  );
};

export default GiftEventList;