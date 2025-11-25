import SideNav from "../components/SideNav";

const MainLayout = ({ children }) => {
    return (
        <div className="flex h-screen w-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 overflow-hidden">
            <SideNav />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {children}
            </div>
        </div>
    );
};

export default MainLayout;
  