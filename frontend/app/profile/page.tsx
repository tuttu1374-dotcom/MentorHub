"use client";

import { useState , useEffect} from "react";
import { UserRound, Camera, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
export default function ProfilePage() {
  const [form, setForm] = useState({
    full_name: "",
    contact_number: "",
    date_of_birth: "",
    gender: "",
    bio: "",
    city: "",
    state: "",
    country: "",
    github_url: "",
    linkedin_url: "",
  });
  
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [photoPath, setPhotoPath] = useState(""); 
  const [avatarUrl, setAvatarUrl] = useState("");
  const[userRole, setUserRole] = useState("");
  const [expertise, setExpertise] = useState("");
  const [skills, setSkills] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [qualification, setQualification] = useState("");
  const [availability, setAvailability] = useState("");
  const [instituteName, setInstituteName] = useState("");
  const [course, setCourse] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [learningGoals, setLearningGoals] = useState("");
  const [interestedSkills, setInterestedSkills] = useState("");


  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  
  
  const handlePhoto = async (
  e: React.ChangeEvent<HTMLInputElement>
) => {
  const file = e.target.files?.[0];

  if (!file) return;

  
  const previewUrl = URL.createObjectURL(file);
  setPhoto(previewUrl);
  setPhotoName(file.name);

  
  await handlePhotoUpload(file);
};

  const removePhoto = () => {
    if (photo) {
      URL.revokeObjectURL(photo);
    }

    setPhoto("");
    setPhotoName("");
  };

   useEffect(() => {
     const loadProfile = async () => {
      const {
      data: { user },
         } = await supabase.auth.getUser();
       if(user) {
           setUserRole(user.user_metadata?.role|| "");
     }
    if (!user) {
        alert("Please login first.");
       return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

      if (user.user_metadata?.role === "mentor") {
        const { data: mentorData } = await supabase.from("mentor_details").select("*").eq("user_id", user.id).maybeSingle();

  if (mentorData) {
    setExpertise(mentorData.expertise || "");
    setSkills(mentorData.skills || "");
    setExperienceYears(
      mentorData.experience_years?.toString() || ""
    );
    setQualification(mentorData.qualification || "");
    setAvailability(mentorData.availability || "");
  }
}

    if (error) {
      alert(error.message);
      return;
    }

    if (data) {
         setAvatarUrl(data.avatar_Url || "");
         setPhoto(data.avatar_Url || "");
      setForm({
        full_name: data.full_name || "",
        contact_number: data.contact_number || "",
        date_of_birth: data.date_of_birth || "",
        gender: data.gender || "",
        bio: data.bio || "",
        city: data.city || "",
        state: data.state || "",
        country: data.country || "",
        github_url: data.github_url || "",
        linkedin_url: data.linkedin_url || "",
      });
    }
  };

  loadProfile();
}, []);

useEffect(() => {
  async function loadStudentDetails() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.user_metadata?.role !== "student") {
      return;
    }

    const { data, error } = await supabase
      .from("student_details")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Student details error:", error.message);
      return;
    }

    if (data) {
      setInstituteName(data.institute_name || "");
      setCourse(data.course || "");
      setEducationLevel(data.education_level || "");
      setLearningGoals(data.learning_goals || "");
      setInterestedSkills(data.interested_skills || "");
    }
  }

  loadStudentDetails();
}, []);
const handlePhotoUpload = async (file: File) => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    alert("Please login first.");
    return;
  }

  const fileExt = file.name.split(".").pop();
  const filePath = `${user.id}/${Date.now()}.${fileExt}`;

  const { error } = await supabase.storage
    .from("avatars")
    .upload(filePath, file);

  if (error) {
    alert(error.message);
    return;
  }

  setPhotoPath(filePath);
  setPhotoName(file.name);

  const { data } = supabase.storage
    .from("avatars")
    .getPublicUrl(filePath);

  setAvatarUrl(data.publicUrl);
  setPhoto(data.publicUrl);

  alert("Photo uploaded successfully!");
};

  const handleSaveProfile = async () => {
      const {
        data: { user },
        error: userError,


      } = await supabase.auth.getUser();
      if(userError || !user) {

           alert("Please login first.");
           return;
            
      }
      const { error } = await supabase.from("profiles").upsert(
        {
            user_id : user.id, ...form,
            avatar_url: avatarUrl,
        },
        {onConflict: "user_id"}
      );
      if(error){
          alert(error.message);
          return;
      }
      alert("Profile saved successfully!");
  }

  const handleSaveStudentDetails = async () => {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "student") {
        alert("Student login required.");
        return;
    }

    const { error } = await supabase.from("student_details").upsert(
      {
        user_id: user.id,
        institute_name: instituteName,
        course,
        education_level: educationLevel,
        learning_goals: learningGoals,
        interested_skills: interestedSkills,
        },
          { onConflict: "user_id" }
      );

     if (error) {
    alert(error.message);
    return;
     }

        alert("Student details saved successfully!");
   };

   


   const handleSaveMentorDetails = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "mentor") {
    alert("Only mentors can save these details.");
    return;
  }

  const { error } = await supabase
    .from("mentor_details")
    .upsert(
      {
        user_id: user.id,
        expertise,
        skills,
        experience_years: experienceYears
          ? Number(experienceYears)
          : null,
        qualification,
        availability,
      },
      { onConflict: "user_id" }
    );

  if (error) {
    alert(error.message);
    return;
  }

  alert("Mentor details saved successfully!");
};
  const inputStyle =
    "w-full rounded-lg border border-purple-200 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 outline-none transition focus:border-purple-600 focus:ring-2 focus:ring-purple-100";
    
  return (
    <main className="min-h-screen bg-purple-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">

        
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-purple-900">
            Complete Your Profile
          </h1>

          <p className="mt-2 text-gray-600">
            Add your personal information to get started.
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-lg sm:p-8">

        
          <h2 className="mb-6 border-b border-purple-100 pb-3 text-xl font-bold text-purple-800">
            Personal Information
          </h2>

          
          <div className="mb-8 flex flex-col items-center">

            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-purple-100 bg-purple-50">

              {photo ? (
                <img
                  src={photo}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound
                  size={56}
                  strokeWidth={1.5}
                  className="text-purple-600"
                />
              )}

            </div>

            <p className="mt-3 font-semibold text-gray-800">
              Profile Photo
            </p>

            {photoName && (
              <p className="mt-1 max-w-full truncate text-sm text-gray-500">
                {photoName}
              </p>
            )}

            <div className="mt-3 flex flex-wrap justify-center gap-3">

              <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-purple-100 px-4 py-2 font-semibold text-purple-800 hover:bg-purple-200">

                <Camera size={18} />

                {photo ? "Change Photo" : "Upload Photo"}

                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhoto}
                  className="hidden"
                />

              </label>

              {photo && (
                <button
                  type="button"
                  onClick={removePhoto}
                  className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-600 hover:bg-red-100"
                >
                  <Trash2 size={18} />
                  Remove Photo
                </button>
              )}

            </div>
          </div>

          
          <div className="grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block font-semibold text-gray-700">
                Full Name 
              </label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-gray-700">
                Contact Number 
              </label>
              <input
                type="tel"
                name="contact_number"
                value={form.contact_number}
                onChange={handleChange}
                placeholder="Enter mobile number"
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-gray-700">
                Date of Birth
              </label>
              <input
                type="date"
                name="date_of_birth"
                value={form.date_of_birth}
                onChange={handleChange}
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-gray-700">
                Gender
              </label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className={inputStyle}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">
                  Prefer not to say
                </option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block font-semibold text-gray-700">
                About Yourself (Bio)
              </label>
              <textarea
                name="bio"
                rows={4}
                value={form.bio}
                onChange={handleChange}
                placeholder="Write something about yourself..."
                className={inputStyle}
              />
            </div>

          </div>

          
          <h2 className="mb-5 mt-9 border-b border-purple-100 pb-3 text-xl font-bold text-purple-800">
            Location Information
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">

            {(["city", "state", "country"] as const).map((field) => (
              <div key={field}>
                <label className="mb-2 block font-semibold capitalize text-gray-700">
                  {field}
                </label>

                <input
                  name={field}
                  value={form[field]}
                  onChange={handleChange}
                  placeholder={`Enter your ${field}`}
                  className={inputStyle}
                />
              </div>
            ))}

          </div>

          
          <h2 className="mb-5 mt-9 border-b border-purple-100 pb-3 text-xl font-bold text-purple-800">
            Social Links
          </h2>

          <div className="space-y-5">

            <div>
              <label className="mb-2 block font-semibold text-gray-700">
                GitHub Profile URL
              </label>

              <input
                type="url"
                name="github_url"
                value={form.github_url}
                onChange={handleChange}
                placeholder="https://github.com/username"
                className={inputStyle}
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-gray-700">
                LinkedIn Profile URL
              </label>

              <input
                type="url"
                name="linkedin_url"
                value={form.linkedin_url}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/username"
                className={inputStyle}
              />
            </div>

          </div>

          
            <button
          type="button"
           onClick={handleSaveProfile}
          className="mt-8 w-full rounded-lg bg-purple-700 px-6 py-3 font-bold text-white transition hover:bg-purple-800">
                       Save Profile

          </button>
         
          
        </div>
                 {userRole === "student" && (
  <section className="mt-6 rounded-xl border-2 border-purple-300 bg-white p-6">
    <h2 className="mb-5 text-xl font-bold text-purple-950">
      Student Details
    </h2>

    <div className="space-y-4">
      <input
        type="text"
        value={instituteName}
        onChange={(e) => setInstituteName(e.target.value)}
        placeholder="Institute Name"
        className="w-full rounded-lg border-2 border-purple-400 p-3 text-gray-900"
      />

      <input
        type="text"
        value={course}
        onChange={(e) => setCourse(e.target.value)}
        placeholder="course (e.g. BCA)"
        className="w-full rounded-lg border-2 border-purple-400 p-3 text-gray-900"
      />

      <input
        type="text"
        value={educationLevel}
        onChange={(e) => setEducationLevel(e.target.value)}
        placeholder="Education Level"
        className="w-full rounded-lg border-2 border-purple-400 p-3 text-gray-900"
      />

      <textarea
        value={learningGoals}
        onChange={(e) => setLearningGoals(e.target.value)}
        placeholder="Learning Goals"
        className="w-full rounded-lg border-2 border-purple-400 p-3 text-gray-900"
      />

      <textarea
        value={interestedSkills}
        onChange={(e) => setInterestedSkills(e.target.value)}
        placeholder="Interested Skills"
        className="w-full rounded-lg border-2 border-purple-400 p-3 text-gray-900"
      />

      <button
        type="button"
        onClick={handleSaveStudentDetails}
        className="w-full rounded-lg bg-purple-700 p-3 font-semibold text-white hover:bg-purple-800">
        Save Student Details
      </button>
      </div>
       </section>
     )}
          {userRole === "mentor" && (
  <div className="mt-8 rounded-xl border bg-white p-6">
    <h2 className="mb-5 text-xl font-bold text-purple-900">
      Mentor Professional Details
    </h2>

    <div className="space-y-4">
      <input
        value={expertise}
        onChange={(e) => setExpertise(e.target.value)}
        placeholder="Expertise"
        className="w-full rounded-lg border border-purple-300 bg-white p-3 text-gray-900 placeholder:text-gray-500 focus:border-purple-600 focus:outline-none"
      />

      <input
        value={skills}
        onChange={(e) => setSkills(e.target.value)}
        placeholder="Skills (e.g. Java, React)"
        className="w-full rounded-lg border border-purple-300 bg-white p-3 text-gray-900 placeholder:text-gray-500 focus:border-purple-600 focus:outline-none"
      />

      <input
        type="number"
        value={experienceYears}
        onChange={(e) => setExperienceYears(e.target.value)}
        placeholder="Experience in Years"
        className="w-full rounded-lg border border-purple-300 bg-white p-3 text-gray-900 placeholder:text-gray-500 focus:border-purple-600 focus:outline-none"
      />

      <input
        value={qualification}
        onChange={(e) => setQualification(e.target.value)}
        placeholder="Qualification"
        className="w-full rounded-lg border border-purple-300 bg-white p-3 text-gray-900 placeholder:text-gray-500 focus:border-purple-600 focus:outline-none"
      />

      <input
        value={availability}
        onChange={(e) => setAvailability(e.target.value)}
        placeholder="Availability"
        className="w-full rounded-lg border border-purple-300 bg-white p-3 text-gray-900 placeholder:text-gray-500 focus:border-purple-600 focus:outline-none"
      />

      <button
        type="button"
        onClick={handleSaveMentorDetails}
        className="w-full rounded-lg bg-purple-700 px-6 py-3 font-semibold text-white"
      >
        Save Mentor Details
      </button>
    </div>
  </div>
)}
      </div>
    </main>
  );
}