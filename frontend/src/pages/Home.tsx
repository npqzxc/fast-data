import { useEffect, useState } from 'react';
import { Table, Button, Space, Typography, Card, message, Popconfirm, Alert } from 'antd';
import { PlusOutlined, DeleteOutlined, BarChartOutlined, PlaySquareOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import type { AuthUser } from '../auth';

const { Title } = Typography;

interface HomeProps {
  currentUser: AuthUser;
}

export default function Home({ currentUser }: HomeProps) {
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const isAdmin = currentUser.role === 'admin';

  const fetchForms = async () => {
    try {
      setLoading(true);
      const data = await api.get('/forms');
      setForms(data as any);
    } catch (error) {
      message.error('无法获取表单列表');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/forms/${id}`);
      message.success('删除成功');
      fetchForms();
    } catch (error: any) {
      if (error?.response?.status === 403) {
        message.error('仅管理员可以删除表单');
        return;
      }
      message.error('删除失败');
    }
  };

  const columns = [
    { title: '编号', dataIndex: 'id', key: 'id' },
    { title: '标题', dataIndex: 'title', key: 'title', render: (text: string) => <strong className="text-gray-800">{text}</strong> },
    { title: '描述', dataIndex: 'description', key: 'description' },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', render: (text: string) => new Date(text).toLocaleString() },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          <Link to={`/fill/${record.id}`}>
            <Button type="primary" size="small" icon={<PlaySquareOutlined />}>
              填写
            </Button>
          </Link>
          <Link to={`/data/${record.id}`}>
            <Button size="small" icon={<BarChartOutlined />}>
              数据与统计
            </Button>
          </Link>
          {isAdmin && (
            <Popconfirm title="确定要删除该表单吗？" onConfirm={() => handleDelete(record.id)}>
              <Button danger size="small" icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <Title level={3} style={{ margin: 0 }}>我的工作台</Title>
        {isAdmin && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            className="bg-blue-600 hover:bg-blue-500 shadow-md"
            onClick={() => navigate('/builder')}
          >
            创建新表单
          </Button>
        )}
      </div>

      {!isAdmin && (
        <Alert
          className="mb-4"
          type="info"
          showIcon
          message="当前账号为普通用户"
          description="普通用户可以填写表单、查看数据统计，但不能创建或删除字段。"
        />
      )}

      <Card bordered={false} className="shadow-sm rounded-xl">
        <Table
          columns={columns}
          dataSource={forms}
          rowKey="id"
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
}
