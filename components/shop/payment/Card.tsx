"use client";

import "@/styles/OldPaper.css";

interface ComponentProps {
  className?: string;
  children: React.ReactNode;
  handleModalClose: () => void;
}

export default function PaymentsContainer({
  className,
  children,
  handleModalClose,
}: ComponentProps) {
  return (
    <div
      className={`${className} bg__card--yellow shadow-retro container__border--retro z-10 flex w-[20rem] max-w-sm transform flex-col items-center justify-center gap-4 rounded-lg px-6 py-4  text-black/80 transition duration-500 ease-in-out hover:scale-105`}
    >
      <div
        onClick={() => {
          handleModalClose();
        }}
        className="absolute right-[-0.5rem] top-[-0.5rem] cursor-pointer rounded-full bg-black"
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12ZM8.96963 8.96965C9.26252 8.67676 9.73739 8.67676 10.0303 8.96965L12 10.9393L13.9696 8.96967C14.2625 8.67678 14.7374 8.67678 15.0303 8.96967C15.3232 9.26256 15.3232 9.73744 15.0303 10.0303L13.0606 12L15.0303 13.9696C15.3232 14.2625 15.3232 14.7374 15.0303 15.0303C14.7374 15.3232 14.2625 15.3232 13.9696 15.0303L12 13.0607L10.0303 15.0303C9.73742 15.3232 9.26254 15.3232 8.96965 15.0303C8.67676 14.7374 8.67676 14.2625 8.96965 13.9697L10.9393 12L8.96963 10.0303C8.67673 9.73742 8.67673 9.26254 8.96963 8.96965Z"
              fill="#d22d2d"
            ></path>
          </g>
        </svg>
      </div>
      <h1 className="rounded-lg bg-stone-900/20 p-2 text-center text-2xl font-bold">
        Tipos de Pagamento
      </h1>
      <div className="flex flex-row gap-2">{children}</div>
    </div>
  );
}
