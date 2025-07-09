import SideNav from "../components/SideNav";

const MainLayout = ({ children }) => {
    return (
        <div className="flex h-screen w-screen bg-[#F6F7FB] ">
            <SideNav />
            <div className="content w-screen" >
                {children}
            </div>
        </div>
    );
};

export default MainLayout;
  