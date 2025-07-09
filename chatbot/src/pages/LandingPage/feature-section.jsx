import { MessageSquare, Calendar, BookOpen, GraduationCap, Clock, FileText } from "lucide-react";

const FeatureSection = () => {
    const features = [
        {
        icon: <MessageSquare className="w-8 h-8 text-green-700" />,
        title: "24/7 Support",
        description: "Get instant answers to your questions anytime, anywhere. Our chatbot is always ready to help."
        },
        {
        icon: <Calendar className="w-8 h-8 text-green-700" />,
        title: "Academic Calendar",
        description: "Stay updated with important dates, events, and deadlines throughout the academic year."
        },
        {
        icon: <BookOpen className="w-8 h-8 text-green-700" />,
        title: "Course Information",
        description: "Access detailed information about courses, prerequisites, and program requirements."
        },
        {
        icon: <GraduationCap className="w-8 h-8 text-green-700" />,
        title: "Enrollment Guidance",
        description: "Step-by-step assistance with the enrollment process and registration procedures."
        },
        {
        icon: <Clock className="w-8 h-8 text-green-700" />,
        title: "Real-time Updates",
        description: "Receive immediate notifications about class schedules, campus events, and announcements."
        },
        {
        icon: <FileText className="w-8 h-8 text-green-700" />,
        title: "Document Requests",
        description: "Learn how to request various academic documents and track their processing status."
        }
    ];

    return (
        <div className="bg-gray-50 py-20 px-16">
            <h2 className="text-4xl font-bold text-center mb-16 text-green-700">Our Features</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12 max-w-7xl mx-auto">

                {features.map((feature, index) => (
                    <div 
                    key={index}
                    className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-shadow duration-300"
                    >
                        <div className="mb-4">
                            {feature.icon}
                        </div>
                        <h3 className="text-xl font-semibold mb-3 text-gray-800">
                            {feature.title}
                        </h3>
                        <p className="text-gray-600">
                            {feature.description}
                        </p>
                    </div>
                ))}

            </div>
        </div>
    );

};

export default FeatureSection;