import { z } from "zod";
import { certificationSchema, educationSchema } from "./schema";

export const certifications = z.array(certificationSchema).parse([
  {
    name: "Apollo Graph Developer – Professional",
    issuer: "Apollo GraphQL",
    year: 2023,
    url: "https://www.apollographql.com/tutorials/certifications/c213ec74-5553-4442-b53e-4ec892e682fa",
    badge: {
      src: "/images/badges/apollo-graph-developer-professional.svg",
      width: 248,
      height: 248,
    },
  },
  {
    name: "AWS Certified Solutions Architect – Associate",
    issuer: "Amazon Web Services",
    year: 2022,
    url: "https://www.credly.com/badges/abf8c74c-e476-442f-b152-e382e1eedbc3/public_url",
    badge: {
      src: "/images/badges/aws-solutions-architect-associate.webp",
      width: 240,
      height: 240,
    },
  },
  {
    name: "AWS Certified Cloud Practitioner",
    issuer: "Amazon Web Services",
    year: 2022,
    url: "https://www.credly.com/badges/4d0ebb66-bcf7-4d9b-b22e-087da9905650/public_url",
    badge: { src: "/images/badges/aws-cloud-practitioner.webp", width: 240, height: 240 },
  },
  {
    name: "Apollo Graph Developer – Associate",
    issuer: "Apollo GraphQL",
    year: 2022,
    url: "https://www.apollographql.com/tutorials/certifications/15244270-2823-4f83-aa83-13e36e6c5ff6",
    badge: { src: "/images/badges/apollo-graph-developer-associate.svg", width: 248, height: 248 },
  },
]);

export const education = z.array(educationSchema).parse([
  {
    degree: "Bachelor of Computer Science",
    school: "FPT University",
    start: 2017,
    end: 2020,
  },
]);
