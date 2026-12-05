"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Navbar from "react-bootstrap/Navbar";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import DarkModeToggle from "./DarkModeToggle";

const LINKS = [
  { href: "/market", label: "Market" },
  { href: "/calculator", label: "Industry" },
  { href: "/appraisal", label: "Appraisal" },
  { href: "/picalculator", label: "PI Calculator" },
  { href: "/lpstore", label: "LP Store" },
];

function NavbarMenu() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);

  return (
    <Navbar expand="md" className="site-nav" expanded={expanded} onToggle={setExpanded}>
      <Container>
        <Link href="/" className="site-nav-brand" onClick={() => setExpanded(false)}>
          EVE Helper
        </Link>

        <Navbar.Toggle aria-controls="site-nav-links" />

        <Navbar.Collapse id="site-nav-links">
          <Nav as="ul" className="me-auto site-nav-links">
            {LINKS.map(({ href, label }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={active ? "active" : undefined}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setExpanded(false)}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </Nav>

          <DarkModeToggle />
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavbarMenu;
