import { useState } from 'react';
import { Card, Input, Button, Form, Select, Switch, Typography, message, Divider } from 'antd';
import { PlusOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const { Title, Text } = Typography;
const { Option } = Select;

export default function FormBuilder() {
  const [formConfig] = Form.useForm();
  const [fields, setFields] = useState<any[]>([]);
  const navigate = useNavigate();

  const handleAddField = () => {
    setFields([
      ...fields,
      {
        id: `field_${Date.now()}`,
        name: `field_${Date.now()}`,
        label: '新字段',
        type: 'text',
        required: false,
        calc_rule: ''
      }
    ]);
  };

  const handleFieldChange = (index: number, key: string, value: any) => {
    const newFields = [...fields];
    newFields[index][key] = value;
    setFields(newFields);
  };

  const handleRemoveField = (index: number) => {
    const newFields = [...fields];
    newFields.splice(index, 1);
    setFields(newFields);
  };

  const handleSave = async (values: any) => {
    if (fields.length === 0) {
      return message.warning('请至少添加一个字段');
    }

    const payload = {
      title: values.title,
      description: values.description,
      fields: fields.map(f => ({
        id: f.name, // using name as id for ease
        name: f.name,
        label: f.label,
        type: f.type,
        required: f.required,
        calc_rule: f.calc_rule
      }))
    };

    try {
      await api.post('/forms', payload);
      message.success('表单创建成功！');
      navigate('/');
    } catch (error: any) {
      if (error?.response?.status === 403) {
        message.error('仅管理员可以创建或管理字段');
        return;
      }
      message.error('创建失败，检查网络');
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <Title level={2} className="mb-6 text-slate-800">设计新表单</Title>
      
      <Form form={formConfig} layout="vertical" onFinish={handleSave}>
        <Card className="mb-6 shadow-sm border-0 border-t-4 border-t-blue-500 rounded-lg">
          <Form.Item name="title" label="表单标题" rules={[{ required: true, message: '必填' }]}>
            <Input size="large" placeholder="如：员工报销申请" className="text-lg font-medium" />
          </Form.Item>
          <Form.Item name="description" label="表单说明">
            <Input.TextArea rows={3} placeholder="添加一些填写说明..." />
          </Form.Item>
        </Card>

        <Divider>表单字段配置</Divider>

        {fields.map((field, index) => (
          <Card key={field.id} size="small" className="mb-4 shadow-sm relative overflow-hidden group hover:border-blue-300 transition-colors">
            <Button 
               danger 
               type="text" 
               icon={<DeleteOutlined />} 
               className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
               onClick={() => handleRemoveField(index)}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <Text strong className="block mb-1">标签名称</Text>
                <Input value={field.label} onChange={(e) => handleFieldChange(index, 'label', e.target.value)} />
              </div>
              <div>
                <Text strong className="block mb-1">字段标识 (用于计算等, 英文)</Text>
                <Input value={field.name} onChange={(e) => handleFieldChange(index, 'name', e.target.value)} />
              </div>
              
              <div>
                <Text strong className="block mb-1">字段类型</Text>
                <Select value={field.type} onChange={(val) => handleFieldChange(index, 'type', val)} className="w-full">
                  <Option value="text">文本 (Text)</Option>
                  <Option value="number">数字 (Number)</Option>
                  <Option value="date">日期 (Date)</Option>
                  <Option value="calculation">计算字段 (Auto Calculate)</Option>
                </Select>
              </div>
              
              <div className="flex items-center space-x-2 pt-6">
                <Switch checked={field.required} onChange={(val) => handleFieldChange(index, 'required', val)} />
                <Text>必填项</Text>
              </div>

              {field.type === 'calculation' && (
                <div className="md:col-span-2 p-3 bg-blue-50 rounded-md mt-2">
                  <Text strong className="block mb-1 text-blue-700">计算公式</Text>
                  <Input 
                    value={field.calc_rule} 
                    placeholder="如: price * quantity" 
                    onChange={(e) => handleFieldChange(index, 'calc_rule', e.target.value)} 
                    className="border-blue-300 focus:border-blue-500"
                  />
                  <Text type="secondary" className="text-xs mt-1 block">提示：输入上述配置的字段标识进行数学运算，如 <code>field_1 + Math.abs(field_2)</code>。支持实时计算。</Text>
                </div>
              )}
            </div>
          </Card>
        ))}

        <Button 
          type="dashed" 
          block 
          icon={<PlusOutlined />} 
          size="large" 
          className="mb-8 h-12 text-blue-600 border-blue-300 hover:border-blue-500 hover:text-blue-500 bg-blue-50"
          onClick={handleAddField}
        >
          添加字段
        </Button>

        <div className="text-center">
          <Button type="primary" htmlType="submit" size="large" icon={<SaveOutlined />} className="px-12 h-12 text-lg shadow-md bg-blue-600 hover:bg-blue-500">
            保存发布表单
          </Button>
        </div>
      </Form>
    </div>
  );
}
