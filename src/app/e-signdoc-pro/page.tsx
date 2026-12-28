import type { Metadata } from "next";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { PERMITTED_USE_VERSION } from "@/lib/permitted-uses";

export const metadata: Metadata = {
  title: "e-SignDoc PRO",
  description: "Finalidade e política de utilização do e-SignDoc PRO.",
};

const sections = [
  { heading: "Para que serve", text: "O serviço destina-se à formalização de manifestações de vontade em documentos eletrônicos, como contratos de prestação de serviços, acordos comerciais, termos de aceite, autorizações e declarações, quando a forma eletrônica for admitida." },
  { heading: "O que é", text: "Uma ferramenta de coleta de assinaturas eletrônicas e de produção de evidências associadas ao processo de assinatura. A assinatura eletrônica não se confunde necessariamente com uma assinatura digital baseada em certificado ICP-Brasil." },
  { heading: "Fundamentação jurídica", text: "No Brasil, o art. 10, § 2º, da Medida Provisória nº 2.200-2/2001 admite outros meios de comprovação da autoria e integridade de documentos eletrônicos, inclusive certificados não emitidos pela ICP-Brasil, quando admitidos pelas partes como válidos ou aceitos pela pessoa a quem o documento for oposto. Os arts. 104 e 107 do Código Civil tratam dos requisitos de validade do negócio jurídico e da liberdade de forma, ressalvadas as exigências legais. A Lei nº 14.063/2020 disciplina assinaturas eletrônicas em seu âmbito específico; suas regras não se aplicam indistintamente a todos os contratos privados." },
  { heading: "Evidências de assinatura", text: "O serviço registra eventos do processo de assinatura e disponibiliza evidências associadas ao documento concluído. Conforme a configuração e o fluxo utilizado, podem existir verificações adicionais de acesso. Esses elementos auxiliam a demonstração de autoria e integridade, mas não garantem, isoladamente, a identidade civil do signatário ou a aceitação do documento em qualquer situação." },
  { heading: "Limites do serviço", text: "Nesta oferta, não se disponibiliza assinatura qualificada ICP-Brasil nem se afirma que as assinaturas atendam aos requisitos de assinatura avançada. A validade do negócio, sua força probatória e sua eventual força executiva são questões distintas e dependem dos requisitos aplicáveis ao caso concreto." },
  { heading: "Documentos não admitidos", text: "Não utilize o serviço para testamentos, atos que exijam escritura pública ou outra forma solene incompatível com o serviço, atos judiciais ou administrativos que exijam procedimento próprio, ou documentos cuja legislação exija assinatura ou identificação que esta oferta não disponibiliza." },
  { heading: "Documentos sujeitos a requisitos especiais", text: "Documentos imobiliários, familiares, sucessórios, de saúde, financeiros, trabalhistas ou sujeitos a regras setoriais podem exigir formalidades específicas. Antes do envio, verifique os requisitos aplicáveis. Não utilize o serviço quando não for possível atendê-los." },
  { heading: "Proteção de dados pessoais", text: "O tratamento de dados pessoais deve observar a Lei nº 13.709/2018 (LGPD), conforme as responsabilidades de cada agente de tratamento. Utilize apenas os dados necessários à finalidade do documento e consulte a política de privacidade disponibilizada pelo serviço." },
  { heading: "Responsabilidades pela utilização", text: "O remetente deve verificar a adequação do documento, a capacidade e os poderes das partes e as formalidades aplicáveis, confirmando a política de utilização antes do envio. A willer · systems disponibiliza a ferramenta; esta página não constitui aconselhamento jurídico nem garantia de validade ou exigibilidade de um documento específico." },
];

export default function ESignDocProPage() {
  return (
    <PublicDocumentShell
      title="e-SignDoc PRO"
      description="A willer · systems disponibiliza o e-SignDoc PRO, serviço destinado à formalização de documentos por meio de assinaturas eletrônicas."
      lastUpdated={PERMITTED_USE_VERSION}
    >
      {sections.map(({ heading, text }) => (
        <section className="space-y-3" key={heading}>
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">{heading}</h2>
          <p>{text}</p>
        </section>
      ))}
    </PublicDocumentShell>
  );
}
