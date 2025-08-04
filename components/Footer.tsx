import { useColor } from './hooks/useColor';

const Footer = () => {
  const { currentColor } = useColor();

  return (
    <section
      className={`flex bottom-0 justify-center items-end py-5 w-full`}
      style={{
        borderTop: '1px solid',
        borderColor: currentColor?.lightest,
      }}
    >
      <div className='font-semibold text-xs'>Copyright 2024 ©Kuro091</div>
    </section>
  );
};

export default Footer;
