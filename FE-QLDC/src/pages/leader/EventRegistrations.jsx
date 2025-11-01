// FE-QLDC/src/pages/leader/EventRegistrations.jsx
import { useState, useEffect } from 'react';
import { 
  Card, Table, Button, Input, Select, Space, Tag, 
  Modal, message, Statistic, Row, Col, Tooltip 
} from 'antd';
import {
  ArrowLeftOutlined,
  SearchOutlined,
  CheckCircleOutlined,
  FileExcelOutlined,
  UserOutlined,
  ClockCircleOutlined,
  GiftOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';

const { Option } = Select;

const EventRegistrations = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  useEffect(() => {
    fetchEventDetails();
    fetchRegistrations();
  }, [id, filterStatus]);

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
      setEvent(response.data.data);
    } catch (error) {
      message.error('Không thể tải thông tin sự kiện');
    }
  };

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'ALL') params.status = filterStatus;

      const response = await axios.get(
        `http://localhost:3000/api/gift-events/${id}/registrations`,
        {
          params,
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      setRegistrations(response.data.data || []);
    } catch (error) {
      message.error('Không thể tải danh sách đăng ký');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkReceived = async (registrationId) => {
    try {
      await axios.post(
        `http://localhost:3000/api/gift-registrations/${registrationId}/mark-received`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      message.success('Đã đánh dấu phát quà');
      fetchRegistrations();
    } catch (error) {
      message.error('Không thể đánh dấu');
    }
  };

  const handleBulkMarkReceived = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('Vui lòng chọn ít nhất một người');
      return;
    }

    Modal.confirm({
      title: 'Xác nhận phát quà',
      content: `Xác nhận đã phát quà cho ${selectedRowKeys.length} người?`,
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await Promise.all(
            selectedRowKeys.map(id => 
              axios.post(
                `http://localhost:3000/api/gift-registrations/${id}/mark-received`,
                {},
                {
                  headers: {
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                  }
                }
              )
            )
          );
          message.success(`Đã đánh dấu phát quà cho ${selectedRowKeys.length} người`);
          setSelectedRowKeys([]);
          fetchRegistrations();
        } catch (error) {
          message.error('Có lỗi xảy ra');
        }
      }
    });
  };

  const handleExport = async () => {
    try {
      const response = await axios.get(
        `http://localhost:3000/api/gift-events/${id}/export`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      // Convert to CSV
      const data = response.data.data;
      const csv = [
        ['STT', 'Họ và tên', 'CMND/CCCD', 'Số điện thoại', 'Ngày đăng ký', 'Trạng thái', 'Ngày nhận quà'],
        ...data.map((item, index) => [
          index + 1,
          item['Họ và tên'],
          item['CMND/CCCD'],
          item['Số điện thoại'],
          item['Ngày đăng ký'],
          item['Trạng thái'],
          item['Ngày nhận quà']
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `danh-sach-dang-ky-${event?.name || 'event'}.csv`;
      link.click();
      
      message.success('Xuất file thành công');
    } catch (error) {
      message.error('Không thể xuất file');
    }
  };

  const getStatusTag = (status) => {
    const config = {
      DA_NHAN_QUA: { color: 'green', text: 'Đã nhận quà' },
      DA_DUYET: { color: 'blue', text: 'Đã duyệt' },
      CHO_DUYET: { color: 'orange', text: 'Chờ duyệt' }
    };
    const c = config[status] || config.DA_DUYET;
    return <Tag color={c.color}>{c.text}</Tag>;
  };

  const stats = {
    total: registrations.length,
    received: registrations.filter(r => r.status === 'DA_NHAN_QUA').length,
    pending: registrations.filter(r => r.status === 'DA_DUYET').length
  };

  const columns = [
    {
      title: 'STT',
      key: 'index',
      width: 60,
      render: (_, __, index) => index + 1
    },
    {
      title: 'Họ và tên',
      key: 'name',
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>
            {record.citizenSnapshot?.fullName || record.citizen?.fullName}
          </div>
          <div style={{ fontSize: 12, color: '#888' }}>
            {record.citizenSnapshot?.age || record.citizen?.age || 0} tuổi • 
            {record.citizenSnapshot?.residenceStatus === 'THUONG_TRU' ? ' Thường trú' : ' Tạm trú'}
          </div>
        </div>
      )
    },
    {
      title: 'CMND/CCCD',
      dataIndex: ['citizenSnapshot', 'idCard'],
      key: 'idCard',
      render: (text, record) => text || record.citizen?.idCard
    },
    {
      title: 'Số điện thoại',
      dataIndex: ['citizen', 'phone'],
      key: 'phone'
    },
    {
      title: 'Ngày đăng ký',
      dataIndex: 'registrationDate',
      key: 'registrationDate',
      render: (date) => new Date(date).toLocaleString('vi-VN')
    },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_, record) => (
        <div>
          {getStatusTag(record.status)}
          {record.receivedDate && (
            <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
              {new Date(record.receivedDate).toLocaleDateString('vi-VN')}
            </div>
          )}
        </div>
      )
    },
    {
      title: 'Hành động',
      key: 'actions',
      render: (_, record) => (
        record.status !== 'DA_NHAN_QUA' && (
          <Button
            type="primary"
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={() => handleMarkReceived(record._id)}
          >
            Đã phát
          </Button>
        )
      )
    }
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: setSelectedRowKeys,
    getCheckboxProps: (record) => ({
      disabled: record.status === 'DA_NHAN_QUA'
    })
  };

  return (
    <div style={{ padding: '24px' }}>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/leader/gift-events')}
        style={{ marginBottom: 16 }}
      >
        Quay lại danh sách sự kiện
      </Button>

      {event && (
        <Card style={{ marginBottom: 24 }}>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <div>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <GiftOutlined />
                {event.name}
              </h2>
              <div style={{ marginTop: 8, color: '#888' }}>
                {new Date(event.startDate).toLocaleDateString('vi-VN')} - 
                {new Date(event.endDate).toLocaleDateString('vi-VN')}
              </div>
            </div>

            <Row gutter={16}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="Tổng đăng ký"
                    value={stats.total}
                    prefix={<UserOutlined />}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="Đã nhận quà"
                    value={stats.received}
                    valueStyle={{ color: '#3f8600' }}
                    prefix={<CheckCircleOutlined />}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="Chưa nhận"
                    value={stats.pending}
                    valueStyle={{ color: '#1890ff' }}
                    prefix={<ClockCircleOutlined />}
                  />
                </Card>
              </Col>
            </Row>
          </Space>
        </Card>
      )}

      <Card
        title={`Danh sách đăng ký (${registrations.length})`}
        extra={
          <Space>
            {selectedRowKeys.length > 0 && (
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={handleBulkMarkReceived}
              >
                Đánh dấu đã phát ({selectedRowKeys.length})
              </Button>
            )}
            <Button
              icon={<FileExcelOutlined />}
              onClick={handleExport}
            >
              Xuất Excel
            </Button>
          </Space>
        }
      >
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="Tìm theo tên, CMND, số điện thoại..."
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
            <Option value="DA_DUYET">Đã duyệt</Option>
            <Option value="DA_NHAN_QUA">Đã nhận quà</Option>
          </Select>
        </Space>

        <Table
          columns={columns}
          dataSource={registrations.filter(r => {
            const name = r.citizenSnapshot?.fullName || r.citizen?.fullName || '';
            const idCard = r.citizenSnapshot?.idCard || r.citizen?.idCard || '';
            const phone = r.citizen?.phone || '';
            return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   idCard.includes(searchTerm) ||
                   phone.includes(searchTerm);
          })}
          rowSelection={rowSelection}
          loading={loading}
          rowKey="_id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Tổng số ${total} đăng ký`
          }}
        />
      </Card>
    </div>
  );
};

export default EventRegistrations;