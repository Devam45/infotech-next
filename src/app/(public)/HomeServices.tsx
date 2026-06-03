"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Laptop, Monitor, Printer, Camera, Wrench, Network, ArrowUpRight } from "lucide-react";

const SERVICES = [
  {
    icon: Laptop,
    title: "Laptops",
    description: "New and refurbished — gaming, business, student picks for every budget.",
    href: "/inventory?category=laptops",
    color: "from-blue-500/20 to-blue-500/5",
  },
  {
    icon: Monitor,
    title: "Desktops & PCs",
    description: "Pre-built systems and custom configurations sized to your work.",
    href: "/inventory?category=desktops",
    color: "from-violet-500/20 to-violet-500/5",
  },
  {
    icon: Wrench,
    title: "Repairs & Service",
    description: "On-site diagnostics, screen replacements, motherboard work, data recovery.",
    href: "/contact",
    color: "from-amber-500/20 to-amber-500/5",
  },
  {
    icon: Camera,
    title: "CCTV Systems",
    description: "Home and shop installations. Full setup including cameras, NVR, and cabling.",
    href: "/inventory?category=cctv",
    color: "from-emerald-500/20 to-emerald-500/5",
  },
  {
    icon: Printer,
    title: "Printers",
    description: "Inkjet, laser, and ink-tank models. We help you pick what fits your volume.",
    href: "/inventory?category=printers",
    color: "from-rose-500/20 to-rose-500/5",
  },
  {
    icon: Network,
    title: "Networking",
    description: "Routers, switches, and Wi-Fi setup. For homes, shops, and small offices.",
    href: "/inventory?category=networking",
    color: "from-cyan-500/20 to-cyan-500/5",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

export function HomeServices() {
  return (
    <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-2xl text-center"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          What we do
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Everything in one shop
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          From a new laptop to a printer repair, we&apos;ve handled it for thousands of customers
          across Dombivli.
        </p>
      </motion.div>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={containerVariants}
        className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {SERVICES.map((service) => {
          const Icon = service.icon;
          return (
            <motion.div key={service.title} variants={cardVariants}>
              <Link
                href={service.href}
                className="group relative block h-full overflow-hidden rounded-2xl border border-slate-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/40 hover:shadow-xl dark:border-slate-700/60 dark:bg-slate-800/40 dark:hover:border-brand-accent/40"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${service.color} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                />
                <div className="relative">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 transition-colors group-hover:bg-white dark:bg-slate-700/60 dark:group-hover:bg-slate-800">
                    <Icon className="h-6 w-6 text-brand-accent" />
                  </div>
                  <h3 className="mt-4 flex items-center gap-1 text-lg font-semibold text-slate-900 dark:text-white">
                    {service.title}
                    <ArrowUpRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {service.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
