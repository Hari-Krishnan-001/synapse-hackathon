import { useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import About from "./components/About";
import Partners from "./components/Partners";
import Highlights from "./components/Highlights";
import Schedule from "./components/Schedule";
import Prizes from "./components/Prizes";
import Tracks from "./components/Tracks";
import Mentors from "./components/Mentors";
import FAQ from "./components/FAQ";
import FinalCTA from "./components/FinalCTA";
import Footer from "./components/Footer";
import RegistrationModal from "./components/RegistrationModal";

function App() {
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const openRegistration = () => {
    setRegistrationOpen(true);
  };

  const closeRegistration = () => {
    setRegistrationOpen(false);
  };

  return (
    <div className="app">
      <Navbar onRegister={openRegistration} />

      <main>
        <Hero onRegister={openRegistration} />

        <Stats />

        <About />

        <Partners />

        <Highlights />

        <Schedule />

        <Prizes />

        <Tracks />

        <Mentors />

        <FAQ />

        <FinalCTA onRegister={openRegistration} />
      </main>

      <Footer />

      <RegistrationModal
        isOpen={registrationOpen}
        onClose={closeRegistration}
      />
    </div>
  );
}

export default App;