import { useEffect } from "react";
import { gsap } from "gsap";
import Image from "next/image";
import { useState } from "react";

interface ComponentProps {
  children: React.ReactNode;
}

export default function InteriorBackground({ children }: ComponentProps) {
  const [windowWidth, setWindowWidth] = useState<number>(0);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (imageLoaded) {
      gsap.to(".background-image", { opacity: 1, duration: 1 });
    }
  }, [imageLoaded]);

  const backgroundImage =
    windowWidth <= 768
      ? "/kakele/interior_background-mobile.png"
      : "/kakele/interior_background.png";

  return (
    <div
      style={{
        position: "relative",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: "100%",
          width: "100%",
          overflow: "hidden",
        }}
      >
        <Image
          alt=""
          src={backgroundImage}
          layout="fill"
          objectFit="cover"
          quality={100}
          onLoad={() => setImageLoaded(true)}
          className="background-image"
          style={{ opacity: 0 }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: "100%",
          width: "100%",
          overflow: "auto",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {children}
      </div>
    </div>
  );
}
