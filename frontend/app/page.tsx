"use client";

import Link from "next/link";

import {
GraduationCap,
Users,
CalendarDays,
MessageCircle,
Code2,
Video,
ArrowRight,
BookOpen,
UserRound,
Target,
CheckCircle2,
} from "lucide-react";

const features = [
{
icon: Users,
title: "One-to-One Mentorship",
description:
"Connect with experienced mentors and receive personalized guidance.",
},
{
icon: CalendarDays,
title: "Session Scheduling",
description:
"Schedule and manage individual learning sessions easily.",
},
{
icon: MessageCircle,
title: "Real-Time Chat",
description:
"Communicate and share ideas with your mentor or student.",
},
{
icon: Code2,
title: "Collaborative Code Editor",
description:
"Write, edit and understand code together during live sessions.",
},
{
icon: Video,
title: "Video Calling",
description:
"Interact face-to-face through live video sessions.",
},
{
icon: BookOpen,
title: "Personalized Learning",
description:
"Improve your knowledge through one-to-one learning experiences.",
},
];

const steps = [
{
number: "01",
icon: UserRound,
title: "Create an Account",
description:
"Register as a Mentor or Student and complete your profile.",
},
{
number: "02",
icon: CalendarDays,
title: "Schedule a Session",
description:
"Mentors schedule personalized sessions with their students.",
},
{
number: "03",
icon: GraduationCap,
title: "Start Learning",
description:
"Connect through video calls, chat and collaborative coding.",
},
];

export default function HomePage() {
return (
<main className="min-h-screen bg-white text-gray-900">

  <nav className="sticky top-0 z-50 bg-white border-b border-gray-100">
    <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

      <Link href="/" className="flex items-center gap-2">
        <div className="bg-violet-700 p-2 rounded-xl text-white">
          <GraduationCap size={27} />
        </div>

        <span className="text-2xl font-bold">
          Mentor<span className="text-violet-700">Hub</span>
        </span>
      </Link>

      <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
        <a href="#home" className="hover:text-violet-700">
          Home
        </a>

        <a href="#features" className="hover:text-violet-700">
          Features
        </a>

        <a href="#how-it-works" className="hover:text-violet-700">
          How It Works
        </a>

        <a href="#about" className="hover:text-violet-700">
          About
        </a>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/login"
          className="px-4 py-2 text-violet-700 font-semibold hover:bg-violet-50 rounded-lg"
        >
          Login
        </Link>

        <Link
          href="/signup"
          className="px-5 py-2.5 bg-violet-700 text-white rounded-lg font-semibold hover:bg-violet-800 transition"
        >
          Sign Up
        </Link>
      </div>

    </div>
  </nav>

  <section
    id="home"
    className="bg-gradient-to-br from-violet-50 to-white"
  >
    <div className="max-w-7xl mx-auto px-6 py-20 md:py-28 grid md:grid-cols-2 gap-16 items-center">

      <div>
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-violet-100 text-violet-800 rounded-full text-sm font-semibold mb-6">
          <GraduationCap size={18} />
          One Mentor. One Student. One Goal.
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight">
          Learn Better.
          <span className="block text-violet-700">
            Grow Together.
          </span>
        </h1>

        <p className="mt-6 text-lg text-gray-600 leading-8 max-w-xl">
          A dedicated one-to-one mentorship platform where
          mentors guide students through personalized learning,
          real-time communication and collaborative coding.
        </p>

        <div className="flex flex-wrap gap-4 mt-8">
          <a
            href="#features"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-violet-700 text-white rounded-xl font-semibold hover:bg-violet-800 transition"
          >
            Explore Features
            <ArrowRight size={19} />
          </a>

          <a
            href="#how-it-works"
            className="px-6 py-3.5 border border-violet-200 text-violet-700 rounded-xl font-semibold hover:bg-violet-50 transition"
          >
            How It Works
          </a>
        </div>

        <div className="grid grid-cols-3 gap-5 mt-12 border-t border-violet-100 pt-7">
          <div>
            <h3 className="text-2xl font-bold text-violet-700">
              1:1
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Mentorship
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold text-violet-700">
              Live
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Sessions
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold text-violet-700">
              Real-time
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Collaboration
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-violet-100 shadow-xl p-7 md:p-9">

          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-sm text-gray-500">
                Welcome to
              </p>

              <h2 className="text-3xl font-bold text-violet-800">
                MentorHub
              </h2>
            </div>

            <div className="p-4 bg-violet-100 text-violet-700 rounded-2xl">
              <GraduationCap size={32} />
            </div>
          </div>

          <div className="bg-violet-50 rounded-2xl p-6 mb-5">
            <p className="text-sm font-semibold text-violet-700">
              PERSONALIZED LEARNING
            </p>

            <h3 className="text-2xl font-bold mt-3">
              Your Journey, Your Mentor
            </h3>

            <p className="text-gray-600 mt-3 leading-7">
              Learn new skills, solve problems and achieve
              your goals with personal guidance.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">

            <div className="border border-gray-100 rounded-2xl p-5">
              <div className="w-12 h-12 bg-violet-100 text-violet-700 rounded-xl flex items-center justify-center mb-4">
                <Users size={25} />
              </div>

              <h3 className="font-bold text-lg">
                Mentor
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                Guide students and share knowledge.
              </p>
            </div>

            <div className="border border-gray-100 rounded-2xl p-5">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-700 rounded-xl flex items-center justify-center mb-4">
                <BookOpen size={25} />
              </div>

              <h3 className="font-bold text-lg">
                Student
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                Learn skills and grow confidently.
              </p>
            </div>

          </div>

          <div className="mt-5 flex items-center gap-3 bg-green-50 rounded-xl p-4">
            <CheckCircle2 size={21} className="text-green-600" />

            <span className="text-sm font-medium text-green-800">
              A dedicated learning environment
            </span>
          </div>

        </div>
      </div>

    </div>
  </section>

  <section id="features" className="py-20 px-6">
    <div className="max-w-7xl mx-auto">

      <div className="text-center max-w-2xl mx-auto mb-14">
        <p className="text-sm font-bold uppercase tracking-widest text-violet-700">
          Platform Features
        </p>

        <h2 className="text-3xl md:text-4xl font-bold mt-3">
          Everything for Better Learning
        </h2>

        <p className="text-gray-500 mt-4 leading-7">
          Useful tools and features that make mentorship
          interactive and effective.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {features.map((feature) => {
          const Icon = feature.icon;

          return (
            <div
              key={feature.title}
              className="p-7 border border-gray-100 rounded-2xl hover:border-violet-200 hover:shadow-lg transition"
            >
              <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-violet-100 text-violet-700 mb-5">
                <Icon size={27} />
              </div>

              <h3 className="text-xl font-bold mb-3">
                {feature.title}
              </h3>

              <p className="text-gray-600 leading-7">
                {feature.description}
              </p>
            </div>
          );
        })}
      </div>

    </div>
  </section>

  <section
    id="how-it-works"
    className="py-20 px-6 bg-violet-50"
  >
    <div className="max-w-7xl mx-auto">

      <div className="text-center mb-14">
        <p className="text-sm font-bold uppercase tracking-widest text-violet-700">
          Getting Started
        </p>

        <h2 className="text-3xl md:text-4xl font-bold mt-3">
          How MentorHub Works
        </h2>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {steps.map((step) => {
          const Icon = step.icon;

          return (
            <div
              key={step.number}
              className="bg-white p-8 rounded-2xl border border-violet-100"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="text-4xl font-extrabold text-violet-200">
                  {step.number}
                </span>

                <div className="w-12 h-12 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Icon size={25} />
                </div>
              </div>

              <h3 className="text-xl font-bold mb-3">
                {step.title}
              </h3>

              <p className="text-gray-600 leading-7">
                {step.description}
              </p>
            </div>
          );
        })}
      </div>

    </div>
  </section>

  <section id="about" className="py-20 px-6">
    <div className="max-w-4xl mx-auto text-center">

      <div className="inline-flex p-4 rounded-2xl bg-violet-100 text-violet-700 mb-5">
        <Target size={32} />
      </div>

      <h2 className="text-3xl md:text-4xl font-bold">
        About MentorHub
      </h2>

      <p className="mt-6 text-lg text-gray-600 leading-8">
        MentorHub is a one-to-one mentorship platform designed
        to connect mentors and students in a dedicated online
        environment. It provides personalized guidance,
        session scheduling, real-time chat, video calling
        and collaborative coding in one place.
      </p>

    </div>
  </section>

  <footer className="bg-violet-950 text-white py-10 px-6">
    <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-5">

      <Link href="/" className="flex items-center gap-2">
        <GraduationCap size={28} />

        <span className="text-2xl font-bold">
          MentorHub
        </span>
      </Link>

      <p className="text-sm text-violet-200">
        One Mentor. One Student. One Goal.
      </p>

      <p className="text-sm text-violet-200">
        © 2026 MentorHub. All rights reserved.
      </p>

    </div>
  </footer>

</main>

);
}