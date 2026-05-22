import { useEffect, useState } from 'react';
import { Table, Typography, Card, Spin, message, Row, Col, Statistic, Button } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { DownloadOutlined, NumberOutlined, AlignLeftOutlined } from '@ant-design/icons';
import api from '../api';

const { Title } = Typography;

export default function DataList() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formConfig, setFormConfig] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [formData, subsData, anData] = await Promise.all([
        api.get(`/forms/${id}`),
        api.get(`/forms/${id}/submissions`),
        api.get(`/forms/${id}/analytics`)
      ]);
      setFormConfig(formData);
      setSubmissions(subsData as unknown as any[]);
      setAnalytics(anData);
    } catch (e) {
      message.error('数据加载失败');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    // Simple CSV export
    if (!formConfig || submissions.length === 0) return message.warning('暂无数据可导出');

    const headers = formConfig.fields.map((f: any) => f.label).join(',');
    const rows = submissions.map(sub => 
      formConfig.fields.map((f: any) => `"${sub.data[f.name] || ''}"`).join(',')
    );

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + ["序号," + headers, ...rows.map((r, i) => `${i + 1},${r}`)].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${formConfig.title}_导出.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <div className="text-center py-20"><Spin size="large" /></div>;
  }

  if (!formConfig) return null;

  const columns = [
    { title: '编号', dataIndex: 'id', key: 'id', fixed: 'left' as const, width: 80 },
    ...formConfig.fields.map((f: any) => ({
      title: f.label,
      dataIndex: ['data', f.name],
      key: f.name,
      render: (text: string) => text !== null && text !== undefined ? text : '-'
    })),
    { 
      title: '提交时间', 
      dataIndex: 'submitted_at', 
      key: 'submitted_at', 
      fixed: 'right' as const, 
      width: 180,
      render: (t: string) => new Date(t).toLocaleString() 
    }
  ];

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <Title level={3} className="m-0 text-slate-800">{formConfig.title} - 数据统计</Title>
        <Button 
           icon={<DownloadOutlined />} 
           onClick={handleExport} 
           type="primary" 
           ghost
        >
          导出CSV
        </Button>
      </div>

      <Row gutter={16} className="mb-8">
        <Col xs={24} sm={12} md={8} lg={6}>
          <Card className="shadow-sm rounded-xl mb-4">
            <Statistic title="总提交次数" value={analytics?.total_submissions || 0} prefix={<AlignLeftOutlined />} />
          </Card>
        </Col>
        
        {analytics?.field_stats && Object.keys(analytics.field_stats).map(key => {
          const stat = analytics.field_stats[key];
          return (
            <Col xs={24} sm={12} md={8} lg={6} key={key}>
              <Card className="shadow-sm rounded-xl mb-4 bg-sky-50">
                <Statistic title={`${stat.label} (平均)`} value={stat.avg.toFixed(2)} prefix={<NumberOutlined />} precision={2} />
                <Statistic title="总计" value={stat.sum.toFixed(2)} valueStyle={{ fontSize: 16, color: '#64748b' }} style={{ marginTop: 8 }} />
              </Card>
            </Col>
          );
        })}
      </Row>

      <Card bordered={false} className="shadow-sm rounded-xl">
        <Table 
          columns={columns} 
          dataSource={submissions} 
          rowKey="id" 
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 20 }}
        />
      </Card>
    </div>
  );
}
