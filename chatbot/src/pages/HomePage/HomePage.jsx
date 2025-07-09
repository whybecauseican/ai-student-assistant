import { ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
// import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
// import { useAuth } from '../../features/auth/hooks/useAuth';
// import { AuthContext } from '../context/AuthContext.js';

// Menu card component
const MenuCard = ({ title, description, icon }) => (
  <div className="group relative p-8 cursor-pointer transform transition-all duration-300 hover:-translate-y-2 overflow-hidden rounded-2xl">
    <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-100 shadow-xl rounded-2xl transition-all duration-300 ease-out" />
    <div className="relative flex gap-6 items-start overflow-hidden">
      <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0 group-hover:bg-green-100 transition-colors duration-300 text-2xl">
        {icon}
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-xl text-gray-800 group-hover:text-green-800 transition-colors duration-300 font-serif truncate">
            {title}
          </h3>
          <ChevronRight className="w-5 h-5 text-green-600 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300 flex-shrink-0" />
        </div>
        <p className="text-lg text-gray-600 leading-relaxed font-serif break-words overflow-hidden text-ellipsis">
          {description}
        </p>
      </div>
    </div>
  </div>
);

// Header component
const Header = () => (
  <div className="text-center mb-20">
    <h1 className="text-7xl font-extrabold mb-6 font-serif">
      Welcome to{" "}
      <span className="bg-gradient-to-r from-green-800 to-green-600 bg-clip-text text-transparent">
        Feubie
      </span>
    </h1>
    <h2 className="text-3xl text-gray-600 font-serif">
      Your Intelligent Campus Companion
    </h2>
  </div>
);

const HomePage = () => {
  // const navigate = useNavigate();
  // const { checkAuthStatus } = useAuth();
  // const { refresh } = useContext()
  // const { isAuthenticated, refresh } = useContext(AuthContext);

  const menuItems = [
    {
      title: "General Information",
      description: "Get an overview of FEU Institute of Technology, including its history, courses, and facilities.",
      icon: "🏛️"
    },
    {
      title: "Admissions & Enrollment",
      description: "Learn about the admission process, requirements, deadlines, and how to submit an application.",
      icon: "📝"
    },
    {
      title: "Tuition & Scholarships",
      description: "Get details about the cost of tuition, payment options, and scholarship opportunities.",
      icon: "🎓"
    },
    {
      title: "Programs & Courses",
      description: "Explore the different undergraduate and graduate programs available at FEU Tech.",
      icon: "📚"
    },
    {
      title: "Academic Calendar",
      description: "Check important dates, including enrollment periods, holidays, and exams.",
      icon: "📅"
    },
    {
      title: "Achievements & Rankings",
      description: "Discover recognitions, awards, and rankings of FEU Tech in the academic community.",
      icon: "🏆"
    }
  ];

  useEffect(() => {
    // refreshAuth();
    //   // const { isAuthenticated, token, email } = checkAuthStatus();
    //   // const { isAuthenticated } = checkAuthStatus();


    //   if (!isAuthenticated) {
    //     // Redirect to landing if not authenticated
    //     navigate("/login");
    //     return;
    //   }

    //   // const profile = localStorage.getItem("userProfile");
    //   // if (profile) {
    //   //   const parsedProfile = JSON.parse(profile);
    //   //   // Extract email and name from the parsed profile
    //   //   const userProfile = {
    //   //     email: parsedProfile.email,
    //   //     name: parsedProfile.complete_name || parsedProfile.first_name || parsedProfile.name || '',
    //   //     course: parsedProfile.degree || parsedProfile.degree_spell_out || '',
    //   //   };
    //   //   // Send to backend to create/find user
    //   //   fetch('/api/auth/microsoft', {
    //   //     method: 'POST',
    //   //     headers: { 'Content-Type': 'application/json' },
    //   //     body: JSON.stringify(userProfile)
    //   //   })
    //   //     .then(res => res.json())
    //   //     .then(user => {
    //   //       if (user && user.userId) {
    //   //         localStorage.setItem('userId', user.userId);
    //   //       }
    //   //     });
    //   // } else {
    //   //   console.warn("⚠️ No user profile found in session.");
    //   // }
  }, []);

  return (
    <div className="bg-gray-50 px-8 py-6 h-screen overflow-y-auto">
      <Header />
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mx-10 ">
        {menuItems.map((item, index) => (
          <MenuCard key={index} {...item} />
        ))}
      </div>
    </div>
  );
};

export default HomePage;