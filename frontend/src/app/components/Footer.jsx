import { IoLogoGithub } from "react-icons/io5";
import { MdEmail } from "react-icons/md";
import { FaDocker } from "react-icons/fa";
import Link from "next/link";

const ICONS = [
  { href: "https://github.com/blinddreamer/eve-helper-frontend", label: "Source code on GitHub", Icon: IoLogoGithub },
  { href: "https://hub.docker.com/r/blinddreamer/eve-helper-frontend", label: "Docker image", Icon: FaDocker },
  { href: "mailto:contact@eve-helper.com", label: "Email us", Icon: MdEmail },
];

function Footer() {
  return (
    <footer className="container site-footer">
      <div className="site-footer-row">
        <div>
          <div className="site-footer-brand">EVE Helper</div>
          <div className="site-footer-tagline">Free industry and market tools for EVE Online</div>
        </div>
        <nav className="site-footer-links" aria-label="Footer">
          <Link href="/about">About</Link>
          <Link href="/cookie-policy">Cookie policy</Link>
          <span className="site-footer-icons">
            {ICONS.map(({ href, label, Icon }) => (
              <a key={href} href={href} aria-label={label} title={label}>
                <Icon aria-hidden="true" />
              </a>
            ))}
          </span>
        </nav>
      </div>
      <p className="site-footer-legal">
        © 2014 CCP hf. All rights reserved. &quot;EVE&quot;, &quot;EVE Online&quot;, &quot;CCP&quot;, and all related
        logos and images are trademarks or registered trademarks of CCP hf.
      </p>
    </footer>
  );
}

export default Footer;
