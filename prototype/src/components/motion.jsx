import React,{useEffect,useRef} from 'react';
import {motion,animate,useMotionValue,useMotionTemplate,useSpring,useReducedMotion} from 'motion/react';
import logo from '../assets/logo-original.png';

const spring={stiffness:210,damping:26,mass:.7};

export function LogoMark({className=''}){
  return <span className={`summit-logo ${className}`} aria-hidden="true"><img src={logo} alt=""/></span>;
}

export function MotionPage({children,className,...props}){
  const reduce=useReducedMotion();
  return <motion.main className={className} {...props} initial={{opacity:0,y:reduce?0:9}} animate={{opacity:1,y:0}} transition={{duration:reduce ? 0.01 : 0.28,ease:[.22,1,.36,1]}}>{children}</motion.main>;
}

export function AnimatedCount({value}){
  const ref=useRef(null),previous=useRef(0),reduce=useReducedMotion();
  useEffect(()=>{
    const from=previous.current;previous.current=value;
    if(reduce){if(ref.current)ref.current.textContent=String(value);return}
    const control=animate(from,value,{duration:.55,ease:[.22,1,.36,1],onUpdate:n=>{if(ref.current)ref.current.textContent=String(Math.round(n))}});
    return()=>control.stop();
  },[value,reduce]);
  return <span className="animated-count"><span ref={ref} aria-hidden="true">{value}</span><span className="sr-only">{value}</span></span>;
}

export function TiltCard({children,className='',intensity=4,...props}){
  const reduce=useReducedMotion(),bounds=useRef(null);
  const x=useMotionValue(0),y=useMotionValue(0),lightX=useMotionValue('50%'),lightY=useMotionValue('30%');
  const rotateX=useSpring(x,spring),rotateY=useSpring(y,spring);
  const glow=useMotionTemplate`radial-gradient(300px circle at ${lightX} ${lightY}, var(--card-glow), transparent 75%)`;
  function move(e){
    if(reduce||e.pointerType==='touch'||!bounds.current)return;
    const b=bounds.current,px=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),py=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));
    x.set((.5-py)*intensity);y.set((px-.5)*intensity);lightX.set(`${px*100}%`);lightY.set(`${py*100}%`);
  }
  return <motion.section className={`motion-card ${className}`} style={{rotateX:reduce?0:rotateX,rotateY:reduce?0:rotateY,transformPerspective:1200}} onPointerEnter={e=>{bounds.current=e.currentTarget.getBoundingClientRect()}} onPointerMove={move} onPointerLeave={()=>{x.set(0);y.set(0)}} whileHover={reduce?undefined:{y:-3}} transition={{type:'spring',...spring}} {...props}>
    <motion.div className="card-light" aria-hidden="true" style={{background:glow}}/>{children}
  </motion.section>;
}

export function ReportStack(){
  return <span className="report-stack" aria-hidden="true"><span className="report-stack-scene"><i className="paper-back"/><i className="paper-middle"/><i className="paper-front"><b/><span/><span/><span/></i></span></span>;
}

export {motion,useReducedMotion};
