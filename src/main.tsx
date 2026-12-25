import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App'

// 使用 HashRouter：GitHub Pages 是纯静态托管，没有服务端路由回退，
// 路径式路由（/repo/owner/name）在刷新或直接打开时会 404。
// 哈希路由（#/repo/owner/name）不依赖服务器，部署在子路径下也能正常工作。
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
