import { useEffect, useState, type ReactElement } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Outlet, Navigate, useLocation } from 'react-router-dom';
import { Layout as AntdLayout, Menu, ConfigProvider, Button, Space, Tag, Spin } from 'antd';
import { FormOutlined, DatabaseOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons';
import Home from './pages/Home';
import FormBuilder from './pages/FormBuilder';
import FormFilling from './pages/FormFilling';
import DataList from './pages/DataList';
import Login from './pages/Login';
import api from './api';
import { clearAuth, getStoredToken, getStoredUser } from './auth';
import type { AuthUser } from './auth';

const { Header, Content, Footer } = AntdLayout;

interface BasicLayoutProps {
  currentUser: AuthUser;
  onLogout: () => void;
}

function BasicLayout({ currentUser, onLogout }: BasicLayoutProps) {
  const location = useLocation();
  const isHomeMenu = location.pathname === '/' || location.pathname.startsWith('/builder');

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#2563eb',
          borderRadius: 8,
          colorBgContainer: '#ffffff',
          wireframe: false,
          fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        },
        components: {
          Button: { controlHeightLG: 48, borderRadiusLG: 10 },
          Card: { borderRadiusLG: 12 },
          Input: { controlHeightLG: 48 },
        },
      }}
    >
      <AntdLayout style={{ minHeight: '100vh', background: '#f8fafc' }}>
        <Header
          className="flex items-center shadow-sm sticky top-0 z-50 transition-all border-b border-gray-100"
          style={{
            backgroundColor: 'rgba(255,255,255,0.85)',
            backdropFilter: 'blur(8px)',
            padding: '0 24px',
          }}
        >
          <div className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500 mr-4 md:mr-10 flex items-center gap-2 tracking-tight">
            <span className="text-blue-600 text-2xl"><DatabaseOutlined /></span>
            <span>数据填报大脑</span>
          </div>
          <Menu
            theme="light"
            mode="horizontal"
            selectedKeys={isHomeMenu ? ['home'] : []}
            style={{ flex: 1, borderBottom: 'none', backgroundColor: 'transparent' }}
            items={[
              { key: 'home', icon: <FormOutlined />, label: <Link to="/">表单管理</Link> },
            ]}
          />
          <Space size={12}>
            <Tag color={currentUser.role === 'admin' ? 'gold' : 'blue'}>
              {currentUser.role === 'admin' ? '管理员' : '普通用户'}
            </Tag>
            <span className="text-slate-700 flex items-center gap-1">
              <UserOutlined />
              {currentUser.username}
            </span>
            <Button type="text" icon={<LogoutOutlined />} onClick={onLogout}>
              退出登录
            </Button>
          </Space>
        </Header>
        <Content style={{ padding: '24px', margin: 0, width: '100%' }}>
          <div
            className="bg-white/90 backdrop-blur-sm p-4 md:p-8 rounded-2xl shadow-sm border border-slate-100/50 ring-1 ring-slate-900/5"
            style={{ minHeight: 'calc(100vh - 134px)' }}
          >
            <Outlet />
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>数据填报系统 ©{new Date().getFullYear()} By AI</Footer>
      </AntdLayout>
    </ConfigProvider>
  );
}

function FullscreenLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spin size="large" />
    </div>
  );
}

function RequireAuth({ currentUser }: { currentUser: AuthUser | null }) {
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <Outlet />;
}

function RequireAdmin({ currentUser, children }: { currentUser: AuthUser | null; children: ReactElement }) {
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AppRoutes() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(getStoredUser());
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const bootstrapUser = async () => {
      const token = getStoredToken();
      if (!token) {
        setCurrentUser(null);
        setInitializing(false);
        return;
      }

      try {
        const user = (await api.get('/auth/me')) as AuthUser;
        setCurrentUser(user);
      } catch {
        clearAuth();
        setCurrentUser(null);
      } finally {
        setInitializing(false);
      }
    };

    void bootstrapUser();
  }, []);

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    clearAuth();
    setCurrentUser(null);
  };

  if (initializing) {
    return <FullscreenLoading />;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={currentUser ? <Navigate to="/" replace /> : <Login onLoginSuccess={handleLoginSuccess} />}
      />

      <Route element={<RequireAuth currentUser={currentUser} />}>
        <Route
          path="/"
          element={<BasicLayout currentUser={currentUser as AuthUser} onLogout={handleLogout} />}
        >
          <Route index element={<Home currentUser={currentUser as AuthUser} />} />
          <Route
            path="builder"
            element={(
              <RequireAdmin currentUser={currentUser}>
                <FormBuilder />
              </RequireAdmin>
            )}
          />
          <Route path="fill/:id" element={<FormFilling />} />
          <Route path="data/:id" element={<DataList />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={currentUser ? '/' : '/login'} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
