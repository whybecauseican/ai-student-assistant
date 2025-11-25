import { Home, List, MessageCircle, ShieldCheck, RefreshCcw, ChevronRight, Bookmark, User } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useContext, useEffect, useState } from "react";

import SignOutButton from "../features/auth/components/SignOutButton";
import { AuthContext } from "../features/auth/context/AuthContext.jsx";

const SideNav = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isExpanded, setIsExpanded] = useState(false);
    const { user, isAdmin } = useContext(AuthContext);
    const readModelInfo = () => {
        if (typeof window === 'undefined') {
            return { id: null, label: null };
        }
        try {
            const label = sessionStorage.getItem('aida.activeModelLabel');
            const id = sessionStorage.getItem('aida.activeModelId');
            return label ? { id: id || null, label } : { id: null, label: null };
        } catch (error) {
            console.warn('Unable to read model info from sessionStorage:', error);
            return { id: null, label: null };
        }
    };
    const [activeModel, setActiveModel] = useState(readModelInfo);

    useEffect(() => {
        const handleModelChange = (event) => {
            if (event?.detail) {
                setActiveModel(event.detail);
            } else {
                setActiveModel(readModelInfo());
            }
        };
        const handleStorage = (event) => {
            if (
                event.storageArea === sessionStorage &&
                event.key &&
                event.key.startsWith('aida.activeModel')
            ) {
                setActiveModel(readModelInfo());
            }
        };
        window.addEventListener('model-info-changed', handleModelChange);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('model-info-changed', handleModelChange);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const displayName = user?.name || (isAdmin ? 'Admin' : 'Student');
    const roleLabel = isAdmin ? 'Administrator' : 'Student';

    const isActive = (path, { exact = false } = {}) => {
        if (exact) {
            return location.pathname === path;
        }
        if (path === '/' && location.pathname === '/') return true;
        if (path === '/') return false;
        return location.pathname === path || location.pathname.startsWith(path + '/');
    };

    return (
        <aside 
            className={`hidden md:flex ${isExpanded ? 'w-72' : 'w-20'} bg-gradient-to-b from-slate-50 to-white shadow-2xl border-r border-gray-200/50 flex-col h-full justify-between transition-all duration-300 ease-in-out backdrop-blur-sm relative group z-50`}
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={() => setIsExpanded(false)}
        >
            {/* Expand/Collapse Indicator */}
            <div className="absolute top-1/2 -right-3 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="w-6 h-6 bg-white rounded-full shadow-lg border border-gray-200 flex items-center justify-center">
                    <ChevronRight className={`w-3 h-3 text-gray-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
            </div>

            {/* Header Section */}
            <div className={`${isExpanded ? 'p-6' : 'p-3'} transition-all duration-300`}>
                {/* Profile Section */}
                <div className="flex flex-col items-center group mb-8">
                    <div className="relative">
                        <div className={`${isExpanded ? 'w-16 h-16' : 'w-12 h-12'} rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 p-1 shadow-xl ring-4 ring-emerald-100 transition-all duration-300 group-hover:ring-6 group-hover:ring-emerald-200 group-hover:scale-105 flex items-center justify-center`}>
                            <User className={`${isExpanded ? 'w-8 h-8' : 'w-6 h-6'} text-white`} />
                        </div>
                        <div className={`absolute -bottom-1 -right-1 ${isExpanded ? 'w-5 h-5' : 'w-4 h-4'} bg-green-400 rounded-full border-3 border-white shadow-lg animate-pulse flex items-center justify-center transition-all duration-300`}>
                            <div className={`${isExpanded ? 'w-2 h-2' : 'w-1.5 h-1.5'} bg-white rounded-full transition-all duration-300`}></div>
                        </div>
                    </div>
                    
                    {isExpanded && (
                        <div className="mt-4 text-center opacity-0 animate-fade-in-up" style={{ animationDelay: '150ms', animationFillMode: 'forwards' }}>
                            <h3 className="font-semibold text-gray-800 text-sm">Welcome back{displayName ? `, ${displayName}` : '!'}</h3>
                            <p className="text-xs text-gray-500 mt-1">{roleLabel}</p>
                            {activeModel?.label && (
                                <p className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold uppercase tracking-wide shadow-sm border border-emerald-100">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                    {activeModel.label}
                                </p>
                            )}
                        </div>
                    )}
                    {!isExpanded && activeModel?.label && (
                        <div className="mt-3 text-center">
                            <div className="mx-auto px-2 py-0.5 bg-emerald-500/15 text-emerald-700 border border-emerald-200 rounded-full text-[9px] font-semibold uppercase tracking-wide">
                                {activeModel.label}
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation Section */}
                <nav className="space-y-2">
                    <NavSectionTitle isExpanded={isExpanded} label="Navigation" delay="200ms" />
                    <NavItem 
                        icon={Home} 
                        label="Home" 
                        onClick={() => navigate('/')} 
                        active={isActive('/')}
                        collapsed={!isExpanded}
                    />
                    <NavItem 
                        icon={MessageCircle} 
                        label="New Chat" 
                        onClick={() => navigate('/chatbot')} 
                        active={isActive('/chatbot')}
                        collapsed={!isExpanded}
                    />
                    <NavItem 
                        icon={List} 
                        label="Chat History" 
                        onClick={() => navigate('/chat-history')} 
                        active={isActive('/chat-history')}
                        collapsed={!isExpanded}
                    />
                    <NavItem 
                        icon={Bookmark} 
                        label="Bookmarks" 
                        onClick={() => navigate('/bookmarks')} 
                        active={isActive('/bookmarks')}
                        collapsed={!isExpanded}
                    />
                    {isAdmin && (
                        <>
                            <NavSectionTitle isExpanded={isExpanded} label="Admin Tools" delay="250ms" />
                            <NavItem 
                                icon={ShieldCheck} 
                                label="Admin Dashboard" 
                                onClick={() => navigate('/admin')} 
                                active={isActive('/admin', { exact: true })}
                                collapsed={!isExpanded}
                            />
                            <NavItem 
                                icon={RefreshCcw} 
                                label="Cache Control" 
                                onClick={() => navigate('/admin/cache')} 
                                active={isActive('/admin/cache', { exact: true })}
                                collapsed={!isExpanded}
                            />
                        </>
                    )}
                </nav>
            </div>

            {/* Footer Section */}
            <div className={`${isExpanded ? 'p-6' : 'p-3'} border-t border-gray-100 transition-all duration-300`}>
                <SignOutButton collapsed={!isExpanded} />
            </div>
        </aside>
    );
};

const NavItem = ({ icon: Icon, label, onClick, active, collapsed }) => (
    <div
        className={`relative flex items-center ${collapsed ? 'justify-center px-2 py-3' : 'gap-4 px-4 py-3'} mx-1 rounded-xl cursor-pointer transition-all duration-300 group transform hover:scale-[1.02] ${
            active 
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-200 scale-[1.02]' 
                : 'text-gray-600 hover:bg-gradient-to-r hover:from-emerald-50 hover:to-emerald-100 hover:text-emerald-700 hover:shadow-md'
        }`}
        onClick={onClick}
        title={collapsed ? label : undefined}
    >
        {/* Background glow for active item */}
        {active && !collapsed && (
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-xl opacity-20 blur-sm"></div>
        )}
        
        {/* Icon */}
        <div className={`relative flex items-center justify-center w-6 h-6 transition-all duration-300 ${
            active ? 'text-white' : 'text-gray-500 group-hover:text-emerald-600'
        } ${collapsed ? 'mx-auto' : ''}`}>
            <Icon className="w-full h-full transition-transform group-hover:scale-110" />
            
            {/* Active indicator for collapsed state */}
            {active && collapsed && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
            )}
        </div>
        
        {/* Label - only show when expanded */}
        {!collapsed && (
            <span
                className={`relative font-medium whitespace-nowrap transition-all duration-300 opacity-0 animate-fade-in-up ${
                    active ? 'text-white' : 'text-gray-700 group-hover:text-emerald-700'
                }`}
                style={{ 
                    animationDelay: '100ms', 
                    animationFillMode: 'forwards',
                    transitionProperty: 'color' 
                }}
            >
                {label}
            </span>
        )}

        {/* Active indicator dot for expanded state */}
        {active && !collapsed && (
            <div className="absolute right-3 w-2 h-2 bg-white rounded-full animate-pulse shadow-sm"></div>
        )}

        {/* Hover indicator */}
        {!active && !collapsed && (
            <div className="absolute left-0 w-1 h-0 bg-emerald-500 rounded-r-full transition-all duration-300 group-hover:h-8 opacity-0 group-hover:opacity-100"></div>
        )}

        {/* Tooltip for collapsed state */}
        {collapsed && (
            <div className="absolute left-full ml-2 px-3 py-1 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap z-50">
                {label}
                <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-800 rotate-45"></div>
            </div>
        )}
    </div>
);

const NavSectionTitle = ({ label, isExpanded, delay = '200ms' }) => {
    if (!isExpanded) return null;
    return (
        <div
            className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 px-3 opacity-0 animate-fade-in-up"
            style={{ animationDelay: delay, animationFillMode: 'forwards' }}
        >
            {label}
        </div>
    );
};

export default SideNav;
