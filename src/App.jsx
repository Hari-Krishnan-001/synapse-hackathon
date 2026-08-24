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

function App() {
  return (
    <div className="app">
      <Navbar />

      <main>
        <Hero />

        <Stats />

        <About />

        <Partners />

        <Highlights />

        <Schedule />

        <Prizes />

        <Tracks />

        <Mentors />

        <FAQ />

        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}

export default App;