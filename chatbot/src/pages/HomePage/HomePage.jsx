import { ChevronRight, Sparkles, ArrowRight, Info, GraduationCap, DollarSign, BookOpen, Calendar, Award } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Menu card component
const MenuCard = ({ title, description, icon, index, navigate, path = '/chatbot' }) => (
  <div 
    className="group relative p-6 cursor-pointer transform transition-all duration-500 hover:-translate-y-3 hover:scale-105 overflow-hidden rounded-3xl bg-white/80 backdrop-blur-sm border border-gray-100/50 shadow-lg hover:shadow-2xl opacity-0 animate-fade-in-up"
    style={{
      animationDelay: `${index * 150}ms`,
      animationFillMode: 'forwards'
    }}
    onClick={() => navigate(path)}
  >
    {/* Background gradient overlay */}
    <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-all duration-500" />
    
    {/* Animated border gradient */}
    <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600 opacity-0 group-hover:opacity-20 transition-all duration-500 blur-sm" />
    
    <div className="relative">
      {/* Icon section */}
      <div className="flex items-center justify-between mb-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-2xl shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110">
            {icon ? (
              <div className="text-white">
                {icon}
              </div>
            ) : (
              <Sparkles className="w-8 h-8 text-white" />
            )}
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center animate-pulse">
            <Sparkles className="w-3 h-3 text-white" />
          </div>
        </div>
        
        <div className="opacity-0 group-hover:opacity-100 transform translate-x-4 group-hover:translate-x-0 transition-all duration-300">
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg">
            <ArrowRight className="w-5 h-5 text-white" />
          </div>
        </div>
      </div>

      {/* Content section */}
      <div className="space-y-3">
        <h3 className="font-bold text-xl text-gray-800 group-hover:text-emerald-700 transition-colors duration-300 leading-tight">
          {title}
        </h3>
        <p className="text-gray-600 group-hover:text-gray-700 transition-colors duration-300 leading-relaxed text-sm">
          {description}
        </p>
      </div>

      {/* Interactive bottom section */}
      <div className="mt-4 pt-4 border-t border-gray-100 group-hover:border-emerald-200 transition-colors duration-300">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500 group-hover:text-emerald-600 transition-colors duration-300">
            Ask Assistant
          </span>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-500 transform group-hover:translate-x-1 transition-all duration-300" />
        </div>
      </div>
    </div>
  </div>
);

// Header component
const Header = ({ navigate }) => (
  <div className="text-center mb-16 relative">
    {/* Floating decorative elements */}
    <div className="absolute -top-10 left-1/4 w-20 h-20 bg-gradient-to-br from-emerald-400/20 to-blue-400/20 rounded-full blur-xl animate-float"></div>
    <div className="absolute -top-5 right-1/3 w-16 h-16 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-xl animate-float" style={{ animationDelay: '1s' }}></div>
    
    <div className="relative">
      {/* Main title with enhanced styling */}
      <div className="mb-6 opacity-0 animate-fade-in-up" style={{ animationDelay: '200ms', animationFillMode: 'forwards' }}>
        <h1 className="text-6xl md:text-7xl font-extrabold leading-tight">
          <span className="text-gray-800">Welcome to </span>
          <span className="bg-gradient-to-r from-emerald-500 via-emerald-600 to-emerald-700 bg-clip-text text-transparent relative">
            Assistant
            <div className="absolute -inset-2 bg-gradient-to-r from-emerald-400/20 to-emerald-600/20 blur-2xl -z-10 animate-pulse"></div>
          </span>
        </h1>
      </div>

      {/* Subtitle with icon */}
      <div className="mb-8 opacity-0 animate-fade-in-up" style={{ animationDelay: '400ms', animationFillMode: 'forwards' }}>
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-2xl md:text-3xl text-gray-600 font-medium">
            Your Intelligent Campus Companion
          </h2>
        </div>
        
        <p className="text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">
          Get instant answers about university admissions, programs, schedules, and more. 
          Click any topic below to start chatting with the assistant!
        </p>
      </div>

      {/* Call-to-action button */}
      <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '600ms', animationFillMode: 'forwards' }}>
        <button
          onClick={() => navigate('/chatbot')}
          className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 hover:from-emerald-600 hover:to-emerald-700"
        >
          <span>Start Chatting with Assistant</span>
          <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  </div>
);

const HomePage = () => {
  const navigate = useNavigate();

  const menuItems = [
    {
      title: "General Information",
      description: "Get an overview of the university, including its history, courses, and facilities.",
      icon: <Info className="w-8 h-8" />,
      path: '/chatbot'
    },
    {
      title: "Admissions & Enrollment",
      description: "Learn about the admission process, requirements, deadlines, and how to submit an application.",
      icon: <GraduationCap className="w-8 h-8" />,
      path: '/chatbot'
    },
    {
      title: "Tuition & Scholarships",
      description: "Get details about the cost of tuition, payment options, and scholarship opportunities.",
      icon: <DollarSign className="w-8 h-8" />,
      path: '/chatbot'
    },
    {
      title: "Programs & Courses",
      description: "Explore the different undergraduate and graduate programs available at the university.",
      icon: <BookOpen className="w-8 h-8" />,
      path: '/chatbot'
    },
    {
      title: "Academic Calendar",
      description: "Check important dates, including enrollment periods, holidays, and exams.",
      icon: <Calendar className="w-8 h-8" />,
      path: '/chatbot?topic=academic-calendar'
    },
    {
      title: "Achievements & Rankings",
      description: "Discover recognitions, awards, and rankings of the university in the academic community.",
      icon: <Award className="w-8 h-8" />,
      path: '/chatbot'
    }
  ];


  useEffect(() => {
    // Component initialization effects can go here
  }, []);

  return (
    <div className="min-h-full bg-transparent overflow-y-auto">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-200/10 rounded-full blur-3xl"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-blue-200/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-1/3 w-64 h-64 bg-purple-200/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 px-6 py-8 max-w-7xl mx-auto">
        <Header navigate={navigate} />
        
        {/* Enhanced grid layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {menuItems.map((item, index) => (
            <MenuCard 
              key={index} 
              {...item} 
              index={index} 
              navigate={navigate}
            />
          ))}
        </div>

        {/* Bottom section with additional info */}
        <div className="mt-16 text-center opacity-0 animate-fade-in-up" style={{ animationDelay: '1000ms', animationFillMode: 'forwards' }}>
          <div className="bg-white/60 backdrop-blur-sm rounded-3xl p-8 border border-gray-100/50 shadow-lg max-w-4xl mx-auto">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">Powered by AI</h3>
            </div>
            <p className="text-gray-600 leading-relaxed max-w-2xl mx-auto">
              The assistant uses advanced artificial intelligence to provide you with accurate, up-to-date information 
              about the university. Get instant answers to your questions 24/7.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <span className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                🤖 AI-Powered
              </span>
              <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                ⚡ Instant Responses
              </span>
              <span className="px-4 py-2 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                🌟 Always Available
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;