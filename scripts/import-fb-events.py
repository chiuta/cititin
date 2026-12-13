#!/usr/bin/env python3
"""Articole-eveniment (ro/en/fr) din pagina Facebook Voyager I • Citit În • orb.ro — doar evenimente care nu existau deja."""
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
ADDR={'ro':'Strada Grigore Alexandrescu 14, București','en':'14 Grigore Alexandrescu Street, Bucharest','fr':'14 rue Grigore Alexandrescu, Bucarest'}
RES={'ro':'Rezervări și detalii (WhatsApp): 0721 831 160 · teatruimersiv@gmail.com','en':'Bookings and details (WhatsApp): 0721 831 160 · teatruimersiv@gmail.com','fr':'Réservations et détails (WhatsApp) : 0721 831 160 · teatruimersiv@gmail.com'}
WHEN={'ro':'Când','en':'When','fr':'Quand'}; WHERE={'ro':'Unde','en':'Where','fr':'Où'}
V='V'; N=None
def L(ro,en,fr): return {'ro':ro,'en':en,'fr':fr}
E=[
('reglaj-poetic-de-sarbatori','2026-12-13',L('13 decembrie 2026, 17:00','13 December 2026, 17:00','13 décembre 2026, 17 h'),V,
 {'ro':('Bine. V-am găsit Reglaj Poetic de Sărbători','Spectacol de teatru non-vizual cu Adina Iftime, Olga Berar și Adrian Ciglenean. „Ca să nu vă fie frică și anul ăsta de sărbători, vă reglăm noi. Masaj – gomaj, pasaj – viraj, miraj – voiaj. Tot poetic.”'),
  'en':('Bine. V-am găsit Poetic Holiday Tune-up','A non-visual theatre performance with Adina Iftime, Olga Berar and Adrian Ciglenean. “So that you are not afraid of the holidays again this year, we will tune you up. Massage – scrub, passage – turn, mirage – voyage. Poetic all the way.”'),
  'fr':('Bine. V-am găsit Réglage poétique des fêtes','Spectacle de théâtre non visuel avec Adina Iftime, Olga Berar et Adrian Ciglenean. « Pour que vous n’ayez pas peur des fêtes cette année encore, nous vous réglons. Massage – gommage, passage – virage, mirage – voyage. Poétique de bout en bout. »')}),
('nidal-colinde-de-cristal','2026-12-06',L('6 decembrie 2026, de la 17:00','6 December 2026, from 17:00','6 décembre 2026, à partir de 17 h'),V,
 {'ro':('NIDAL „Colinde de Cristal” la Voyager I','Concert cu Nidal Ștefan Hamad Al-Essa pe stația Voyager I, cu bilete la intrare și rezervări online.'),
  'en':('NIDAL “Crystal Carols” at Voyager I','A concert by Nidal Ștefan Hamad Al-Essa at the Voyager I station, with tickets available online.'),
  'fr':('NIDAL « Colinde de Cristal » à Voyager I','Concert de Nidal Ștefan Hamad Al-Essa à la station Voyager I, avec billets disponibles en ligne.')}),
('bine-v-am-gasit-nichita-stanescu','2026-11-29',L('29 noiembrie 2026, 17:00','29 November 2026, 17:00','29 novembre 2026, 17 h'),V,
 {'ro':('Bine. V-am găsit Nichita Stănescu','Spectacol de teatru non-vizual cu texte de Nichita Stănescu, în seria duminicală de la Voyager I.'),
  'en':('Bine. V-am găsit Nichita Stănescu','A non-visual theatre performance with texts by Nichita Stănescu, in the Sunday series at Voyager I.'),
  'fr':('Bine. V-am găsit Nichita Stănescu','Spectacle de théâtre non visuel avec des textes de Nichita Stănescu, dans la série dominicale de Voyager I.')}),
('marea-carte-cu-apoloda-da','2026-11-28',L('28 noiembrie 2026','28 November 2026','28 novembre 2026'),V,
 {'ro':('MAREA CARTE CU APOLODA!DA!','Matineu dadaist pentru copii mari și mici.'),
  'en':('THE GREAT BOOK OF APOLODA!DA!','A Dadaist matinée for big and small children.'),
  'fr':('LE GRAND LIVRE D’APOLODA!DA!','Matinée dadaïste pour grands et petits enfants.')}),
('bine-v-am-gasit-hotel-cosmos','2026-11-22',L('22 noiembrie 2026, 17:00','22 November 2026, 17:00','22 novembre 2026, 17 h'),V,
 {'ro':('Bine. V-am găsit HOTEL COSMOS','Spectacol de teatru non-vizual pornind de la antologia de poezie românească science fiction „Hotel Cosmos”, publicată la Fractalia și coordonată de Vasile Leac. Duminici răpitoare pe spația stațială.'),
  'en':('Bine. V-am găsit HOTEL COSMOS','A non-visual theatre performance based on the anthology of Romanian science-fiction poetry “Hotel Cosmos”, published by Fractalia and coordinated by Vasile Leac. Abducting Sundays at the space station.'),
  'fr':('Bine. V-am găsit HOTEL COSMOS','Spectacle de théâtre non visuel à partir de l’anthologie de poésie roumaine de science-fiction « Hotel Cosmos », publiée chez Fractalia et coordonnée par Vasile Leac. Des dimanches ravissants à la station spatiale.')}),
('duminica-orbului-2026','2026-05-17',L('16 mai 2026, 19:30 și 17 mai 2026, 17:30','16 May 2026, 19:30 and 17 May 2026, 17:30','16 mai 2026, 19 h 30 et 17 mai 2026, 17 h 30'),L('Curtea Space Gallery, București','Curtea Space Gallery, Bucharest','Curtea Space Gallery, Bucarest'),
 {'ro':('Duminica Orbului – teatru po(h)etic','În întâmpinarea Duminicii Orbului ne pregătim sâmbătă seară și sărbătorim duminică după-amiază, la Curtea Space Gallery. „Închideți ochii, citiți.”'),
  'en':('The Sunday of the Blind Man – po(h)etic theatre','Ahead of the Sunday of the Blind Man we prepare on Saturday evening and celebrate on Sunday afternoon at Curtea Space Gallery. “Close your eyes, read.”'),
  'fr':('Le dimanche de l’Aveugle – théâtre po(h)étique','Pour accueillir le dimanche de l’Aveugle, nous nous préparons le samedi soir et fêtons le dimanche après-midi à Curtea Space Gallery. « Fermez les yeux, lisez. »')}),
('un-ison-poetic-pentru-rusalii','2026-05-30',L('30 mai 2026','30 May 2026','30 mai 2026'),L('Curtea Space Gallery, București','Curtea Space Gallery, Bucharest','Curtea Space Gallery, Bucarest'),
 {'ro':('un ison poetic (pentru Rusalii)','Spectacol poetic la Curtea Space Gallery, în ajunul Rusaliilor.'),
  'en':('a poetic drone (for Pentecost)','A poetic performance at Curtea Space Gallery on the eve of Pentecost.'),
  'fr':('un ison poétique (pour la Pentecôte)','Spectacle poétique à Curtea Space Gallery, à la veille de la Pentecôte.')}),
('noi-parti-de-orbire-descartes-spinoza-nietzsche','2025-11-30',L('16 noiembrie (Descartes), 23 noiembrie (Spinoza) și 30 noiembrie 2025 (Nietzsche)','16 November (Descartes), 23 November (Spinoza) and 30 November 2025 (Nietzsche)','16 novembre (Descartes), 23 novembre (Spinoza) et 30 novembre 2025 (Nietzsche)'),L('Facultatea de Filosofie, Universitatea din București','Faculty of Philosophy, University of Bucharest','Faculté de philosophie, Université de Bucarest'),
 {'ro':('noi părți de orbire: Descartes, Spinoza, Nietzsche','Continuarea seriei „camera obscura: noi părți de orbire” la Facultatea de Filosofie, cu trei duminici dedicate lui Descartes, Spinoza și Nietzsche.'),
  'en':('new parts of blindness: Descartes, Spinoza, Nietzsche','The continuation of the series “camera obscura: new parts of blindness” at the Faculty of Philosophy, with three Sundays devoted to Descartes, Spinoza and Nietzsche.'),
  'fr':('nouvelles parts de cécité : Descartes, Spinoza, Nietzsche','Suite de la série « camera obscura : nouvelles parts de cécité » à la Faculté de philosophie, avec trois dimanches consacrés à Descartes, Spinoza et Nietzsche.')}),
('citit-in-sentimente-mai-bune','2025-07-30',L('30 iulie 2025','30 July 2025','30 juillet 2025'),L('Strada Louis Blanc nr. 10, București','10 Louis Blanc Street, Bucharest','10 rue Louis Blanc, Bucarest'),
 {'ro':('Citit în sentimente mai bune','Teatru poetic. Teatru orb. Teatru submersiv.'),'en':('Citit în better feelings','Poetic theatre. Blind theatre. Submersive theatre.'),'fr':('Citit în meilleurs sentiments','Théâtre poétique. Théâtre aveugle. Théâtre submersif.')}),
('citit-in-sorescu-orb-04','2025-07-23',L('23 iulie 2025','23 July 2025','23 juillet 2025'),L('Show-room Louis Blanc nr. 10, în spatele Guvernului','Louis Blanc Show-room no. 10, behind the Government building','Show-room Louis Blanc no 10, derrière le Gouvernement'),
 {'ro':('citit în sorescu – orb 04','Performance de teatru poetic la spațiul orb, orb 04 din ciclul prezentărilor de vară. Intrare liberă în limita a 35 de locuri, pe bază de rezervare.'),
  'en':('citit în sorescu – orb 04','A poetic theatre performance at the orb space, orb 04 of the summer presentations cycle. Free entry, limited to 35 seats, by reservation.'),
  'fr':('citit în sorescu – orb 04','Performance de théâtre poétique à l’espace orb, orb 04 du cycle de présentations d’été. Entrée libre dans la limite de 35 places, sur réservation.')}),
('curs-social-media-pentru-artisti','2025-04-02',L('2, 4, 9 și 11 aprilie 2025','2, 4, 9 and 11 April 2025','2, 4, 9 et 11 avril 2025'),L('Strada Plantelor 4, București','4 Plantelor Street, Bucharest','4 rue Plantelor, Bucarest'),
 {'ro':('Curs Social Media pentru Artiști','Curs de nivel începător pentru cei care lucrează în teatru sau în domeniul artistic: cum funcționează Instagram, TikTok și Facebook, cum îți setezi un profil, ce conținut se potrivește lumii teatrului, cum creezi postări de impact. 10 module aplicate, exerciții practice. Cost pentru cele 4 sesiuni: 480 lei (fizic) sau 600 lei (online).'),
  'en':('Social Media Course for Artists','A beginner-level course for people working in theatre or the arts: how Instagram, TikTok and Facebook work, how to set up a profile, what content suits the world of theatre, how to create posts with impact. 10 applied modules, practical exercises. Cost for the 4 sessions: 480 lei (in person) or 600 lei (online).'),
  'fr':('Cours de réseaux sociaux pour artistes','Cours de niveau débutant pour celles et ceux qui travaillent dans le théâtre ou les arts : fonctionnement d’Instagram, TikTok et Facebook, création d’un profil, contenus adaptés au monde du théâtre, publications percutantes. 10 modules appliqués, exercices pratiques. Coût des 4 séances : 480 lei (présentiel) ou 600 lei (en ligne).')}),
('citit-in-mihai-eminescu-fabrik','2025-01-18',L('18 ianuarie 2025, 18:30','18 January 2025, 18:30','18 janvier 2025, 18 h 30'),L('Fabrik, Strada Ceremușului 3, București','Fabrik, 3 Ceremușului Street, Bucharest','Fabrik, 3 rue Ceremușului, Bucarest'),
 {'ro':('Citit În Mihai Eminescu @ Fabrik','„Cel mai romantic loc pentru un date cu M. Eminescu”, cu toată dragostea pentru hârtie, obiecte și spațiu poetic. Un Eminescu aproape nou, resetat la Fabrik, de Ziua Culturii Naționale.'),
  'en':('Citit În Mihai Eminescu @ Fabrik','“The most romantic place for a date with M. Eminescu”, with all our love for paper, objects and poetic space. An almost new Eminescu, reset at Fabrik, for National Culture Day.'),
  'fr':('Citit În Mihai Eminescu @ Fabrik','« L’endroit le plus romantique pour un rendez-vous avec M. Eminescu », avec tout notre amour du papier, des objets et de l’espace poétique. Un Eminescu presque neuf, réinitialisé à Fabrik, pour la Journée de la culture nationale.')}),
('citit-in-vasile-leac','2023-08-23',L('23 august 2023, 20:00','23 August 2023, 20:00','23 août 2023, 20 h'),L('A46 Venue, București','A46 Venue, Bucharest','A46 Venue, Bucarest'),
 {'ro':('Citit În Vasile Leac','„Filmul interior” miercuri de la 20:00 la A46 Venue. La cererea publicului, poezia de acțiune se întoarce.'),
  'en':('Citit În Vasile Leac','“The inner film” on Wednesday from 20:00 at A46 Venue. By popular demand, action poetry returns.'),
  'fr':('Citit În Vasile Leac','« Le film intérieur » mercredi à partir de 20 h à A46 Venue. À la demande du public, la poésie d’action revient.')}),
('citit-in-gellu-naum-2023','2023-08-03',L('3 august 2023','3 August 2023','3 août 2023'),N,
 {'ro':('Citit În Gellu Naum','Spectacol cu texte de Gellu Naum, Fernando Pessoa, Nichita Stănescu și Florentin Popa, despre foamea de concret, la închiderea seriei VIU – Vrăji și Incantații Urbane (ART HUB). Intrare liberă, pe bază de rezervare la cititin23@gmail.com sau 0721 831 160.'),
  'en':('Citit În Gellu Naum','A performance with texts by Gellu Naum, Fernando Pessoa, Nichita Stănescu and Florentin Popa, about the hunger for the concrete, closing the VIU – Urban Spells and Incantations series (ART HUB). Free entry, by reservation at cititin23@gmail.com or 0721 831 160.'),
  'fr':('Citit În Gellu Naum','Spectacle avec des textes de Gellu Naum, Fernando Pessoa, Nichita Stănescu et Florentin Popa, sur la faim de concret, à la clôture de la série VIU – Sorts et incantations urbains (ART HUB). Entrée libre, sur réservation à cititin23@gmail.com ou au 0721 831 160.')}),
]
for slug,date,when,place,tr in E:
    for lang in ('ro','en','fr'):
        t,d=tr[lang]
        parts=[d,f"**{WHEN[lang]}:** {when[lang]}"]
        if place==V: parts+= [f"**{WHERE[lang]}:** {ADDR[lang]}", RES[lang]]
        elif place: parts.append(f"**{WHERE[lang]}:** {place[lang]}")
        body='\n\n'.join(parts)+'\n'
        if lang=='ro':
            open(os.path.join(R,'content/posts',slug+'.md'),'w',encoding='utf8').write(f"---\ntitle: {t}\ndate: {date}\ntags: eveniment\nsummary: {d[:200]}\nsource: https://www.facebook.com/voyageri.cititin.orb\ndraft: false\n---\n{body}")
        else:
            open(os.path.join(R,'content/i18n',lang,'posts',slug+'.md'),'w',encoding='utf8').write(f"---\ntitle: {t}\nsummary: {d[:200]}\n---\n{body}")
print(len(E),'evenimente noi')
