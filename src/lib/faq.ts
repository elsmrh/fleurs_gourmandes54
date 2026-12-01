export interface FaqItem {
  question: string
  answer: string
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Combien de temps à l'avance faut-il commander un bouquet ?",
    answer:
      "Un délai minimum de 48 heures est requis pour toute commande, sous réserve de disponibilité dans le planning. Pour les mariages, baptêmes ou commandes de plus de 30 cupcakes, nous vous conseillons de réserver 2 à 3 semaines à l'avance.",
  },
  {
    question: "Où se fait le retrait et proposez-vous la livraison ?",
    answer:
      "Les créations sont à retirer sur rendez-vous directement à notre atelier à Nancy (54). Une livraison est également possible sur devis selon la distance et sous réserve d'un montant minimum de commande.",
  },
  {
    question: "Comment transporter et conserver mon bouquet de cupcakes ?",
    answer:
      "Le bouquet doit être transporté bien à plat (idéalement sur le plancher côté passager ou dans le coffre calé) et à l'abri de la chaleur. Conservez-le au réfrigérateur dès votre arrivée, puis sortez-le 20 à 30 minutes avant la dégustation pour que la génoise et la crème retrouvent tout leur moelleux.",
  },
  {
    question: "Puis-je personnaliser les parfums, les couleurs et les fleurs ?",
    answer:
      "Oui, chaque bouquet est 100 % personnalisé ! Lors de votre demande en ligne, vous choisissez le format, les parfums des inserts faits maison, vos teintes préférées, le thème de l'événement ainsi qu'un petit message sur-mesure si vous le souhaitez.",
  },
  {
    question: "Comment se déroule la validation et le règlement de ma commande ?",
    answer:
      "Votre demande en ligne est gratuite et sans engagement immédiat : vous recevez votre devis personnalisé sous 24 à 48h. Une fois validé, le règlement s'effectue lors du retrait (ou avec acompte pour les commandes événementielles). Pensez à nous signaler toute allergie alimentaire (gluten, œufs, lait, fruits à coque) dans le formulaire.",
  },
]
