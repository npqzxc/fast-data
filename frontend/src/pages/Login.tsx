import { useMemo, useState } from 'react';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import { setAuth } from '../auth';
import type { AuthUser } from '../auth';

const { Title, Text } = Typography;

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

interface LocationState {
  from?: string;
}

export default function Login({ onLoginSuccess }: LoginPageProps) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [form] = Form.useForm();

  const redirectTo = useMemo(() => {
    const state = location.state as LocationState | null;
    if (state?.from && state.from.startsWith('/')) {
      return state.from;
    }
    return '/';
  }, [location.state]);

  const handleLogin = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      const data = (await api.post('/auth/login', values)) as LoginResponse;
      if (data.token_type !== 'bearer') {
        throw new Error('Unsupported token type');
      }
      setAuth(data.access_token, data.user);
      onLoginSuccess(data.user);
      message.success('登录成功');
      navigate(redirectTo, { replace: true });
    } catch {
      message.error('用户名或密码错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md shadow-lg rounded-2xl border-0">
        <div className="text-center mb-6">
          <Title level={2} className="mb-2">数据填报系统登录</Title>
          <Text type="secondary">请输入账号密码访问系统</Text>
        </div>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleLogin}
          autoComplete="off"
          requiredMark={false}
        >
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              size="large"
              placeholder="如：admin"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              size="large"
              placeholder="请输入密码"
            />
          </Form.Item>

          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  );
}
