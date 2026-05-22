import { useEffect, useState } from 'react';
import { Form, Input, InputNumber, DatePicker, Button, Typography, Spin, message, Card } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { SendOutlined } from '@ant-design/icons';
import api from '../api';

const { Title, Text, Paragraph } = Typography;

export default function FormFilling() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formConfig, setFormConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [antForm] = Form.useForm();
  
  useEffect(() => {
    fetchForm();
  }, [id]);

  const fetchForm = async () => {
    try {
      const data = await api.get(`/forms/${id}`);
      setFormConfig(data);
    } catch (error) {
      message.error('无法加载表单数据');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const calculateFields = (allValues: any) => {
    if (!formConfig) return;

    const calcFields = formConfig.fields.filter((f: any) => f.type === 'calculation');
    if (calcFields.length === 0) return;

    let updates: any = {};
    let shouldUpdate = false;

    // Build the scope for evaluate ensuring all fields are present
    const scope: any = {};
    formConfig.fields.forEach((f: any) => {
      const val = allValues[f.name];
      // Use raw value or 0 if undefined, let JS handle the boolean logic
      scope[f.name] = (typeof val === 'number') ? val : (Number(val) || undefined);
    });

    calcFields.forEach((cf: any) => {
      try {
        if (cf.calc_rule) {
          const keys = Object.keys(scope);
          const values = Object.values(scope);
          const fn = new Function(...keys, `return ${cf.calc_rule};`);
          const result = fn(...values);
          
          const formatted = isNaN(result) ? 0 : Number(result.toFixed(2));
          if (allValues[cf.name] !== formatted) {
             updates[cf.name] = formatted;
             shouldUpdate = true;
          }
          scope[cf.name] = formatted;
        }
      } catch (e) {
        if (allValues[cf.name] !== 0) {
           updates[cf.name] = 0;
           shouldUpdate = true;
        }
        scope[cf.name] = 0;
      }
    });

    if (shouldUpdate) {
      antForm.setFieldsValue(updates);
    }
  };

  useEffect(() => {
    if (formConfig) {
      setTimeout(() => {
        calculateFields(antForm.getFieldsValue(true));
      }, 100);
    }
  }, [formConfig]);

  const onValuesChange = (_: any, allValues: any) => {
    calculateFields(allValues);
  };

  const handleFinish = async () => {
    try {
      // For submission we should extract exactly what's shown including calculation results
      // values doesn't automatically contain disabled field values in older antDs, 
      // but if we use getFieldsValue(true) we can get them.
      const submitData = antForm.getFieldsValue(true);
      
      // format dates if any
      formConfig.fields.forEach((f: any) => {
        if (f.type === 'date' && submitData[f.name]) {
          submitData[f.name] = submitData[f.name].format('YYYY-MM-DD');
        }
      });

      await api.post(`/forms/${id}/submissions`, { data: submitData });
      message.success('提交成功！感谢您的填写。');
      navigate('/');
    } catch (e) {
      message.error('提交失败，请重试');
    }
  };

  if (loading) {
    return <div className="text-center py-20"><Spin size="large" /></div>;
  }

  if (!formConfig) return null;

  return (
    <div className="max-w-2xl mx-auto py-8">
      <Card bordered={false} className="shadow-lg rounded-2xl bg-white border-t-8 border-t-blue-500 overflow-hidden mb-6">
        <Title level={2} className="mt-0 mb-2">{formConfig.title}</Title>
        <Paragraph type="secondary" className="text-base text-gray-500">{formConfig.description}</Paragraph>
      </Card>

      <Card bordered={false} className="shadow-md rounded-xl">
        <Form
          form={antForm}
          layout="vertical"
          onValuesChange={onValuesChange}
          onFinish={handleFinish}
          size="large"
          className="space-y-6"
        >
          {formConfig.fields.map((field: any) => {
            
            let InputComponent = null;
            let rules: any[] = [{ required: field.required, message: `请填写 ${field.label}` }];

            if (field.type === 'text') {
              InputComponent = <Input placeholder={`请输入 ${field.label}`} />;
              rules.push({ type: 'string', message: `${field.label}必须是有效文本` });
            } else if (field.type === 'number') {
              InputComponent = <InputNumber className="w-full" placeholder="输入数字" />;
              rules.push({ type: 'number', message: `${field.label}必须是数字` });
            } else if (field.type === 'date') {
              InputComponent = <DatePicker className="w-full" placeholder="选择日期" />;
              rules.push({ type: 'object', message: `${field.label}必须是有效日期` });
            } else if (field.type === 'calculation') {
              InputComponent = <InputNumber className="w-full bg-gray-50 text-blue-800 font-bold" disabled precision={2} />;
              rules.push({ type: 'number', message: `${field.label}必须是有效计算结果` });
            }

            return (
              <Form.Item
                key={field.name}
                name={field.name}
                label={<span className="font-semibold text-gray-700">{field.label} &nbsp; {field.type==='calculation' && <Text type="secondary" className="font-normal text-xs">(自动计算: {field.calc_rule})</Text>}</span>}
                rules={rules}
                className="mb-8"
              >
                {InputComponent}
              </Form.Item>
            );
          })}
          
          <div className="pt-6 border-t border-gray-100 mt-8">
             <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                icon={<SendOutlined />}
                className="h-14 text-lg bg-blue-600 hover:bg-blue-500 rounded-lg shadow-md hover:shadow-lg transition-all"
             >
                提交表单
             </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
}
