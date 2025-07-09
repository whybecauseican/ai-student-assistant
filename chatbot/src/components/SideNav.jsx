import { Home, Plus, List } from "lucide-react";
import { useNavigate } from "react-router-dom";

import userProfile from "../assets/images/default-pic.png";

import SignOutButton from "../features/auth/components/SignOutButton";

const SideNav = () => {
    const navigate = useNavigate();

    return (
        <aside className="hidden md:flex w-64 bg-white shadow-lg border-r border-gray-300 p-6 flex flex-col space-y-6 flex-none h-full justify-between animate-slide-in-left transition-all duration-500">
            <div>
                {/* Profile picture with hover animation */}
                <div className="flex flex-col items-center group">
                    <img
                        className="w-16 h-16 rounded-full border border-gray-300 shadow transition-transform duration-300 group-hover:scale-105 group-hover:shadow-xl"
                        src={userProfile}
                        alt="Profile"
                    />
                </div>

                <hr className="border-gray-300 my-6" />

                {/* Navigation  */}
                <nav className="flex flex-col space-y-3">
                    <NavItem icon={Home} label="Home" onClick={() => navigate('/home')} />
                    <NavItem icon={Plus} label="New Chat" onClick={() => navigate('/chatbot')} />
                    <NavItem icon={List} label="Chat History" onClick={() => navigate('/chat-history')} />
                </nav>
            </div>
            <SignOutButton />
        </aside>
    );
};

const NavItem = ({ icon: Icon, label, onClick, active, collapsed }) => (
    <div
        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all group
        ${active ? 'bg-green-50 border-l-4 border-green-500 text-green-700 shadow' : 'hover:bg-green-50 hover:text-green-700'}
        ${collapsed ? 'justify-center' : ''}`}
        onClick={onClick}
    >
        <Icon className="w-6 h-6 transition-transform group-hover:scale-110" />
        <span
            className={`font-medium whitespace-nowrap transition-all duration-300
                ${collapsed ? 'opacity-0 -translate-x-4 pointer-events-none w-0' : 'opacity-100 translate-x-0 ml-2 w-auto'}`}
            style={{ transitionProperty: 'opacity, transform, width, margin' }}
            title={collapsed ? label : undefined}
        >
            {label}
        </span>
    </div>
);

export default SideNav;
