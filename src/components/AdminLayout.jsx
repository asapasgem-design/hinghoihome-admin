import Sidebar from './Sidebar.jsx';
import { sx } from '../lib/sx.js';

export default function AdminLayout({ active, mainStyle, children }) {
  return (
    <div className="r-shell" style={sx('min-height: 100vh; display: flex; flex-wrap: wrap; background: #F4F5F7')}>
      <div className="r-side no-print" style={sx('flex: 0 0 260px; max-width: 100%; background: #1E2235; display: flex')}>
        <Sidebar active={active} />
      </div>
      <div className="r-main" style={sx(mainStyle)}>{children}</div>
    </div>
  );
}
