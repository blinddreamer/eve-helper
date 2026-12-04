import { IoLogoGithub } from "react-icons/io5";
import { MdEmail } from "react-icons/md";
import { FaDocker } from "react-icons/fa";
import Link from "next/link";
import { CardBody, CardText, CardFooter, Card } from "react-bootstrap";

function Footer() {
  return (
    <>
      <Card className="text-center cardh">
        <CardBody>
          <CardText>
            {/* Made with ❤️ by{" "}
            <a href="https://evewho.com/character/92997815">
              <span id="linkz">Gnomcho Kraitan</span>
            </a> */}
          </CardText>
        </CardBody>

        <CardFooter className="text-muted">
          <span id="icons">
            <a href="https://github.com/blinddreamer/eve-helper-frontend" aria-label="Source code on GitHub">
              <IoLogoGithub />
            </a>{" "}
          </span>
          <span id="icons">
            <a href="https://hub.docker.com/r/blinddreamer/eve-helper-frontend" aria-label="Docker image">
              <FaDocker />
            </a>{" "}
          </span>
          <span id="icons">
            <a href="mailto:contact@eve-helper.com" aria-label="Email us">
              <MdEmail />
            </a>
          </span>
        </CardFooter>
        <p />
        <div id="legal">
          <Link href="/about">About</Link> · <Link href="/cookie-policy">Cookie Policy</Link>
          <br />
          © 2014 CCP hf. All rights reserved. "EVE", "EVE Online", "CCP", and
          all related logos and images are trademarks or registered trademarks
          of CCP hf.
        </div>
      </Card>
    </>
  );
}

export default Footer;
