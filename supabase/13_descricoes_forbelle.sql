-- Descrições dos produtos Forbelle (marca lida no rótulo das fotos), 19/12/2026.
-- Só altera produtos.descricao; o nome é conferido junto com o id.
-- Cada update para tudo se não achar exatamente 1 produto.

do $sql$
declare n int;
begin
  update produtos set descricao = $d$Marcante e cheia de personalidade, a romã ganha uma versão irresistível neste body splash: frutal, envolvente e feito para quem gosta de ser notada.

É a Forbelle fazendo o que sabe fazer de melhor: transformar um gesto simples do dia a dia em um momento de carinho com você.

Por que você vai amar
• Fragrância frutal, leve e refrescante
• Pele macia e perfumada
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle
Conteúdo: 200 ml$d$
  where id = 36 and nome ilike '%Romã%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 36 não encontrado'; end if;

  update produtos set descricao = $d$Doce na medida, com aquele toque de fruta fresca: o Body Splash Mirtilo envolve a pele em um perfume delicado e cheio de charme.

Tem o capricho que faz a gente gostar tanto da Forbelle: fragrância gostosa, frasco lindo e um cuidado que cabe em qualquer rotina.

Por que você vai amar
• Fragrância frutal, leve e refrescante
• Pele macia e perfumada
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle
Conteúdo: 200 ml$d$
  where id = 37 and nome ilike '%Mirtilo%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 37 não encontrado'; end if;

  update produtos set descricao = $d$Vibrante, feminino e impossível de ignorar. O Body Splash Cereja traz o aroma da fruta em um perfume leve, perfeito para alegrar o dia.

Com a qualidade Forbelle, aquela marca que a gente experimenta uma vez e quer conhecer a coleção inteira.

Por que você vai amar
• Fragrância frutal, leve e refrescante
• Pele macia e perfumada
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle
Conteúdo: 200 ml$d$
  where id = 38 and nome ilike '%Cereja%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 38 não encontrado'; end if;

  update produtos set descricao = $d$Alegre, suculento e delicado: o Body Splash Framboesa é daqueles perfumes que deixam o dia mais leve já na primeira borrifada.

Um mimo com a assinatura Forbelle, que entende como poucas de fragrâncias gostosas de usar todos os dias.

Por que você vai amar
• Fragrância frutal, leve e refrescante
• Pele macia e perfumada
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle
Conteúdo: 200 ml$d$
  where id = 39 and nome ilike '%Framboesa%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 39 não encontrado'; end if;

  update produtos set descricao = $d$Delicada, fresca e elegante, a lichia é a escolha de quem gosta de um perfume suave, com um toque exótico. Uma delícia nos dias quentes.

A Forbelle acertou em cheio: um perfume leve e sofisticado, com o capricho que já é a cara da marca.

Por que você vai amar
• Fragrância frutal, leve e refrescante
• Pele macia e perfumada
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle
Conteúdo: 200 ml$d$
  where id = 40 and nome ilike '%Lichia%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 40 não encontrado'; end if;

  update produtos set descricao = $d$Um convite para matar a vontade de um cheirinho doce e divertido. O Body Splash Uva perfuma com leveza e deixa um rastro delicioso.

Mais uma fragrância apaixonante da Forbelle, marca que prova que se cuidar pode ser simples, gostoso e cheio de estilo.

Por que você vai amar
• Fragrância frutal, leve e refrescante
• Pele macia e perfumada
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle
Conteúdo: 200 ml$d$
  where id = 41 and nome ilike '%Uva%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 41 não encontrado'; end if;

  update produtos set descricao = $d$Sofisticado do frasco à fragrância. O Body Splash Good Glow é um perfume oriental floral envolvente, que une o calor do café e da amêndoa à delicadeza das flores brancas.

É a Forbelle Professional em sua versão mais elegante: um body splash com presença de perfume e a leveza ideal para o dia a dia.

Notas da fragrância
• Topo: café e amêndoa
• Coração: jasmim sambac e tuberosa
• Fundo: fava tonka e cacau

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle Professional
Conteúdo: 200 ml$d$
  where id = 43 and nome ilike '%Good Glow%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 43 não encontrado'; end if;

  update produtos set descricao = $d$Um perfume delicado e marcante para acompanhar você o dia todo. O Body Splash Daanny é uma fragrância floral ambarada amadeirada, que combina a luminosidade do jasmim, o toque sensual do âmbar e a elegância do cedro.

Com o requinte da Forbelle Professional, perfuma o corpo com toque suave e transforma o pós-banho no melhor momento do dia.

Notas da fragrância
• Jasmim solar: floral e luminoso
• Âmbar translúcido: quente e sensual
• Cedro: amadeirado e elegante

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle Professional
Conteúdo: 200 ml$d$
  where id = 45 and nome ilike '%Daanny%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 45 não encontrado'; end if;

  update produtos set descricao = $d$Pele macia, hidratada e deliciosamente perfumada. A Loção Hidratante Good Glow une cuidado e perfume em um só passo, com a fragrância envolvente da linha Good Glow.

E tem o detalhe que a gente adora na Forbelle Professional: passou, secou! Dá para aplicar e se vestir sem perder tempo.

Por que você vai amar
• Hidrata e perfuma ao mesmo tempo
• Toque macio
• Secagem rápida, perfeita para a rotina corrida
• Válvula pump, prática de usar

Como usar
Espalhe pelo corpo com a pele limpa e seca, de preferência depois do banho, massageando até absorver. Para intensificar o perfume, finalize com o Body Splash Good Glow.

Marca: Forbelle Professional
Conteúdo: 240 g$d$
  where id = 44 and nome ilike '%Good Glow%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 44 não encontrado'; end if;

  update produtos set descricao = $d$O segundo passo do seu ritual de cuidado. A Loção Hidratante Daanny hidrata e perfuma a pele com a fragrância delicada e marcante da linha Daanny.

A Forbelle Professional caprichou na textura: toque seco e secagem rápida, para você sair do banho hidratada, cheirosa e pronta para o dia.

Por que você vai amar
• Hidrata e perfuma ao mesmo tempo
• Toque seco
• Secagem rápida
• Válvula pump, prática de usar

Como usar
Espalhe pelo corpo com a pele limpa e seca, de preferência depois do banho, massageando até absorver. Para prolongar a perfumação, finalize com o Body Splash Daanny.

Marca: Forbelle Professional
Conteúdo: 240 g$d$
  where id = 47 and nome ilike '%Daanny%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 47 não encontrado'; end if;

  update produtos set descricao = $d$Para quem é apaixonada por baunilha. A Loção Hidratante Vanilla envolve a pele em um perfume doce e aconchegante, enquanto cuida dela com leveza.

É a prova de que a Forbelle Professional pensa em cada detalhe: hidratação com toque seco e aquele jeitinho "passou, secou!" que facilita a vida.

Por que você vai amar
• Hidrata e perfuma ao mesmo tempo
• Toque seco
• Secagem rápida
• Válvula pump, prática de usar

Como usar
Espalhe pelo corpo com a pele limpa e seca, de preferência depois do banho, massageando até absorver.

Marca: Forbelle Professional
Conteúdo: 240 g$d$
  where id = 49 and nome ilike '%Vanilla%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 49 não encontrado'; end if;

  update produtos set descricao = $d$Porque você merece se sentir rica todos os dias! A Loção Hidratante Rica! deixa a pele macia, hidratada e deliciosamente perfumada.

Com a sofisticação da Forbelle Professional, ela transforma a hidratação diária em um pequeno luxo, do frasco elegante ao perfume que fica na pele.

Por que você vai amar
• Pele macia e hidratada
• Perfume delicioso
• Válvula pump, prática de usar

Como usar
Espalhe pelo corpo com a pele limpa e seca, de preferência depois do banho, massageando até absorver.

Marca: Forbelle Professional
Conteúdo: 240 g$d$
  where id = 51 and nome ilike '%Rica!%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 51 não encontrado'; end if;

  update produtos set descricao = $d$Banho com cara de spa. O Sabonete Líquido Rica! limpa a pele com suavidade e promove uma sensação de frescor e bem-estar.

É a Forbelle Professional elevando o banho de todo dia: frasco elegante, perfume agradável e um cuidado que a gente sente na pele.

Por que você vai amar
• Limpeza suave para o corpo
• Sensação de frescor e bem-estar
• Ideal para o uso diário
• Válvula pump, prática de usar

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos. Depois, complete o ritual com a Loção Hidratante Rica!

Marca: Forbelle Professional
Conteúdo: 250 ml$d$
  where id = 53 and nome ilike '%Rica!%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 53 não encontrado'; end if;

end $sql$;
