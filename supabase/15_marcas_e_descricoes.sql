-- Marcas lidas nas fotos e descrições no padrão das Forbelle (19/12/2026).
-- Só altera produtos.descricao e produtos.marca (a marca só entra onde estava vazia).
-- O md5 confere a descrição antiga: se alguém já tiver mudado o texto, para tudo e não grava nada.

do $sql$
declare n int;
begin
  -- Ruby Rose Melu Magical Gloss
  update produtos set marca = coalesce(marca, 'Melu'), descricao = $d$Um pouco de magia para os seus lábios. O Magical Gloss tem partículas de brilho e um acabamento luminoso cheio de personalidade.

Só podia ser Melu, a linha divertida da Ruby Rose que a gente quer colecionar.

Por que você vai amar
• Acabamento luminoso
• Partículas de brilho
• Cores Love Potion e Witch Kiss

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Melu
Conteúdo: 5,6 ml$d$
  where id = 7 and md5(coalesce(descricao, '')) = '2c57538b4272fab8ffc14e8fada8c738';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 7: descrição mudou ou não existe'; end if;

  -- Gloss Wonder - Gloss da Vovó - Love Rain
  update produtos set marca = coalesce(marca, 'Love Rain'), descricao = $d$O queridinho de sempre, com cara nova. O Gloss Wonder tem embalagem colorida com beijinhos dourados e é um charme dentro e fora da bolsa.

A Love Rain caprichou no visual: dá vontade de ter um de cada cor.

Por que você vai amar
• Embalagem com detalhes dourados
• Fácil de aplicar
• Disponível em várias cores

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Love Rain$d$
  where id = 8 and md5(coalesce(descricao, '')) = '3de10b315ec4863a25bc15cb4a0cccef';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 8: descrição mudou ou não existe'; end if;

  -- Lápis de Boca - Lipstick pen
  update produtos set marca = coalesce(marca, null), descricao = $d$O truque para uma boca bem desenhada. O lápis de boca ajuda a contornar os lábios e a dar mais definição ao batom.

Por que você vai amar
• Ajuda a definir o contorno
• Aplicação precisa
• Combina com batom ou gloss

Como usar
Contorne os lábios a partir do centro e preencha, se quiser. Finalize com batom ou gloss.$d$
  where id = 11 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 11: descrição mudou ou não existe'; end if;

  -- Balm Labial Morango
  update produtos set marca = coalesce(marca, null), descricao = $d$Lábios macios com um toque de morango. Este balm hidrata, protege do ressecamento e vem em uma embalagem tão fofa que vira enfeite.

Por que você vai amar
• Ajuda a manter os lábios macios
• Toque de morango
• Cabe em qualquer bolsa

Como usar
Aplique sobre os lábios sempre que sentir necessidade. Fica ótimo também antes do batom.$d$
  where id = 14 and md5(coalesce(descricao, '')) = 'dfc8f0619a393b1293469233f7c30b3c';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 14: descrição mudou ou não existe'; end if;

  -- Máscara de cílios 2 em 1
  update produtos set marca = coalesce(marca, 'T&G'), descricao = $d$Dois passos, um olhar inesquecível. A Máscara de Cílios Tango 4D tem duas etapas para você construir volume, definição e alongamento.

A T&G colocou dois efeitos na mesma embalagem, para ir do natural ao marcante.

Por que você vai amar
• Sistema de duas etapas
• Volume e definição
• Acabamento marcante

Como usar
Aplique a primeira etapa da raiz às pontas. Em seguida, passe a segunda até chegar ao volume desejado. Evite o contato com os olhos.

Marca: T&G$d$
  where id = 21 and md5(coalesce(descricao, '')) = 'fe98ed32f65df1c1d1a2fa241c95caef';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 21: descrição mudou ou não existe'; end if;

  -- Delineador de olhos - Tango
  update produtos set marca = coalesce(marca, 'T&G'), descricao = $d$Traço firme e olhar marcante. O Delineador Tango tem pincel fino, que facilita desde a linha delicada até o gatinho.

Com a embalagem dourada e elegante da T&G, ele também é lindo na penteadeira.

Por que você vai amar
• Pincel fino e preciso
• Cor preta intensa
• Embalagem elegante

Como usar
Trace uma linha rente aos cílios, do canto interno para o externo, e espere secar. Evite o contato com os olhos.

Marca: T&G$d$
  where id = 22 and md5(coalesce(descricao, '')) = 'bec06f12612c20a831f1ff1e3b495d1d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 22: descrição mudou ou não existe'; end if;

  -- Creme para mãos - Miamake
  update produtos set marca = coalesce(marca, 'Mia Make'), descricao = $d$Mãos macias e perfumadas onde você estiver. O Creme para Mãos Essencial hidrata, absorve rápido e tem uma deliciosa fragrância de abacaxi.

A Mia Make pensou em tudo: cuidado de verdade em um tamanho pocket que não sai mais da bolsa.

Por que você vai amar
• Rápida absorção
• Fragrância de abacaxi
• Tamanho ideal para a bolsa

Como usar
Aplique uma pequena quantidade nas mãos e massageie até absorver. Reaplique sempre que sentir necessidade.

Marca: Mia Make
Conteúdo: 40 g$d$
  where id = 23 and md5(coalesce(descricao, '')) = '6bafca126b08f8642094459473908388';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 23: descrição mudou ou não existe'; end if;

  -- Máscara para olhos
  update produtos set marca = coalesce(marca, null), descricao = $d$Uma pausa dourada para o seu olhar. A máscara para olhos Crystal Collagen Gold tem dois patches em gel que acompanham o contorno da região.

Por que você vai amar
• Formato anatômico
• Textura em gel dourado
• Perfeita para um momento de autocuidado

Como usar
Com o rosto limpo e seco, posicione um patch abaixo de cada olho, sem encostar nos olhos. Siga o tempo indicado na embalagem, retire e descarte.

Conteúdo: 1 sachê com 2 patches$d$
  where id = 24 and md5(coalesce(descricao, '')) = '4d416b209afe4866d75705e397d4ce64';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 24: descrição mudou ou não existe'; end if;

  -- Máscara Labial Hidratante
  update produtos set marca = coalesce(marca, null), descricao = $d$Seus lábios também merecem um momento de spa. Esta máscara em gel se adapta ao formato da boca e traz uma sensação gostosa de hidratação.

Por que você vai amar
• Formato anatômico
• Prática e fácil de usar
• Ótima antes da maquiagem

Como usar
Com os lábios limpos e secos, posicione a máscara sobre a boca. Siga o tempo indicado na embalagem, retire e descarte.

Conteúdo: 1 máscara labial$d$
  where id = 25 and md5(coalesce(descricao, '')) = '9c53a536f2f1597c7568e800391fcd55';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 25: descrição mudou ou não existe'; end if;

  -- Hidratante Hidramais POP
  update produtos set marca = coalesce(marca, 'Hidramais'), descricao = $d$Pele macia e perfumada, em um frasquinho que vai com você. A loção Pop Colágeno hidrata o corpo e deixa um perfume gostoso na pele.

É a Hidramais no formato mais prático: colorida, divertida e perfeita para a bolsa, a academia ou a viagem.

Por que você vai amar
• Pele macia e perfumada
• Loção desodorante hidratante corporal
• Tamanho pocket

Como usar
Espalhe pelo corpo com a pele limpa e seca, massageando até absorver.

Marca: Hidramais
Conteúdo: 40 ml$d$
  where id = 26 and md5(coalesce(descricao, '')) = '56e32f978e9544dd0b94c6d7709d704a';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 26: descrição mudou ou não existe'; end if;

  -- Toalhas desidratadas - 3 unid
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Parece pequena, mas se transforma. Basta um pouco de água para a toalha desidratada se abrir e ficar pronta para o uso.

Uma seleção da Zeliê para facilitar a rotina: leve, compacta e útil em casa, na bolsa ou na viagem.

Por que você vai amar
• Compacta e fácil de levar
• Embaladas uma a uma
• Ideal para a limpeza e os cuidados com a pele

Como usar
Retire da embalagem, umedeça com água até a toalha expandir e abra com cuidado.

Conteúdo: 3 unidades$d$
  where id = 27 and md5(coalesce(descricao, '')) = '19252fe0e3f39663b10a18a8db6f545c';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 27: descrição mudou ou não existe'; end if;

  -- Lip Oil Raios de Sol - Mia Make
  update produtos set marca = coalesce(marca, 'Mia Make'), descricao = $d$Brilho de verão para usar o ano inteiro. O Lip Oil Raios de Sol deixa os lábios luminosos, hidratados e macios.

A Mia Make acertou no conjunto: cor linda, brilho intenso e aquele cuidado que os lábios agradecem.

Por que você vai amar
• Brilho intenso
• Ação hidratante
• Lindo sozinho ou sobre o batom

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Mia Make
Conteúdo: 3 g$d$
  where id = 28 and md5(coalesce(descricao, '')) = '705a498312fce67daa307fc21e4be472';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 28: descrição mudou ou não existe'; end if;

  -- Batom Líquido Mágico - Gloss da vovó
  update produtos set marca = coalesce(marca, 'Bella Femme'), descricao = $d$A mágica acontece nos lábios. O Batom Líquido Mágico reage ao pH e revela um tom rosado ou avermelhado só seu.

A Bella Femme trouxe o clássico da vovó em versão líquida, prática e encantadora.

Por que você vai amar
• Muda de cor nos lábios
• Tom que varia de pessoa para pessoa
• Embalagem com detalhes dourados

Como usar
Aplique uma camada fina sobre os lábios e espere alguns instantes para a cor aparecer. Para intensificar, reaplique.

Marca: Bella Femme
Conteúdo: 4 ml$d$
  where id = 29 and md5(coalesce(descricao, '')) = '0ea5bfeff3015b820520f70ee7d2480f';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 29: descrição mudou ou não existe'; end if;

  -- Mini Lenço Umedecido
  update produtos set marca = coalesce(marca, 'Munila'), descricao = $d$Higiene rápida onde você estiver. O pacotinho de lenços umedecidos é leve, prático e perfeito para ter sempre na bolsa.

Um cuidado da Munila para os imprevistos do dia a dia, gentil com a pele e fácil de usar.

Por que você vai amar
• Sem álcool e sem parabenos
• Com extrato de aloe vera
• Ideal para pele delicada
• Indicado também para mãos e rosto

Como usar
Abra a embalagem, retire um lenço e passe suavemente sobre a pele. Feche bem para os demais não ressecarem.

Marca: Munila
Conteúdo: 8 lenços de 14 cm x 15 cm$d$
  where id = 31 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 31: descrição mudou ou não existe'; end if;

  -- Batom Mágico da Vovó
  update produtos set marca = coalesce(marca, null), descricao = $d$Quem lembra? O Batom Mágico da Vovó é um clássico que atravessa gerações e muda de cor em contato com os lábios.

Por que você vai amar
• Tom rosado ou avermelhado, de acordo com o pH
• Cor que varia de pessoa para pessoa
• Embalagem clássica com detalhes dourados

Como usar
Aplique sobre os lábios e espere alguns instantes para a cor aparecer. Para intensificar, reaplique.$d$
  where id = 32 and md5(coalesce(descricao, '')) = 'fa199db2556a7680d559d76d0870a6dd';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 32: descrição mudou ou não existe'; end if;

  -- Sabonete Líquido Corporal Good Glow - 250ml
  update produtos set marca = coalesce(marca, 'Videlli'), descricao = $d$O banho também pode brilhar. O Sabonete Líquido Good Glow tem textura dourada e cintilante e deixa a pele com sensação de frescor e maciez.

É a Videlli transformando um momento de todo dia em um pequeno luxo, do frasco elegante ao perfume.

Por que você vai amar
• Sensação de frescor e maciez
• Textura dourada e cintilante
• Ideal para o uso diário
• Válvula pump, prática de usar

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos. Depois, complete o ritual com a Loção Hidratante Good Glow.

Marca: Videlli
Conteúdo: 250 ml$d$
  where id = 42 and md5(coalesce(descricao, '')) = 'd418a017465bb54c7a7fa6fca282cdd7';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 42: descrição mudou ou não existe'; end if;

  -- Sabonete Líquido Corporal Daanny - 250ml
  update produtos set marca = coalesce(marca, 'Videlli'), descricao = $d$O primeiro passo do ritual Daanny. Este sabonete líquido limpa com suavidade e deixa o corpo perfumado, pronto para a hidratação.

Tem a delicadeza da Videlli em cada detalhe: cor linda, perfume gostoso e um frasco que enfeita o banheiro.

Por que você vai amar
• Limpeza suave e perfumada
• Sensação de frescor
• Ideal para o uso diário
• Válvula pump, prática de usar

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos. Depois, complete o ritual com a Loção Hidratante e o Body Splash Daanny.

Marca: Videlli
Conteúdo: 250 ml$d$
  where id = 46 and md5(coalesce(descricao, '')) = '1aaa4baa30cecf8347a4c9aed7c228cc';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 46: descrição mudou ou não existe'; end if;

  -- Desodorante Colônia Body Splash Vanilla -250ml
  update produtos set marca = coalesce(marca, 'Videlli'), descricao = $d$Perfume e brilho no mesmo frasco. O Body Splash Vanilla perfuma o corpo e traz partículas de brilho dourado para uma pele iluminada.

É a Videlli em seu lado mais radiante: perfeita para o dia a dia e irresistível nas ocasiões especiais.

Por que você vai amar
• Fragrância envolvente de vanilla
• Partículas de brilho dourado
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Videlli
Conteúdo: 250 ml$d$
  where id = 48 and md5(coalesce(descricao, '')) = '5214ed42d75f085cd436cc58236a6c05';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 48: descrição mudou ou não existe'; end if;

  -- Sabonete Líquido Corporal Vanilla - 250ml
  update produtos set marca = coalesce(marca, 'Videlli'), descricao = $d$Banho com clima de aconchego. O Sabonete Líquido Vanilla une limpeza, suavidade e um toque perfumado na pele.

A Videlli acertou no conjunto: aparência dourada, fragrância envolvente e um cuidado gostoso de repetir todos os dias.

Por que você vai amar
• Limpeza com suavidade
• Toque perfumado na pele
• Linda aparência dourada
• Válvula pump, prática de usar

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos. Depois, complete o ritual com a Loção Hidratante Vanilla.

Marca: Videlli
Conteúdo: 250 ml$d$
  where id = 50 and md5(coalesce(descricao, '')) = 'bd9c56ddeac95492a50f4f3957b2ebb6';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 50: descrição mudou ou não existe'; end if;

  -- Desodorante Colônia Body Splash Rica! – 200ml
  update produtos set marca = coalesce(marca, 'Videlli'), descricao = $d$Para se sentir rica em qualquer ocasião. O Body Splash Rica! perfuma levemente o corpo e combina frescor, leveza e um toque de aconchego.

Com a assinatura elegante da Videlli, é aquele perfume fácil de amar e gostoso de usar todos os dias.

Por que você vai amar
• Perfuma levemente o corpo
• Sensação de frescor e bem-estar
• Prático para reaplicar ao longo do dia

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Videlli
Conteúdo: 200 ml$d$
  where id = 52 and md5(coalesce(descricao, '')) = '4f5064e44493bb1d818f0d79e8992b17';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 52: descrição mudou ou não existe'; end if;

  -- Máscara Facial Peel Off – Super Poderes | 8g
  update produtos set marca = coalesce(marca, 'Super Poderes'), descricao = $d$Skincare com muito glamour. A máscara facial peel off traz cor e brilho para aquele momento só seu, e sai inteirinha depois de secar.

A Super Poderes deixou o autocuidado divertido: são cinco versões, uma mais linda que a outra.

Escolha a sua
• 24K Gold: com pigmentos minerais de ouro
• Glitter Prata: com ácido hialurônico
• Rosé Gold: com extrato de laranja
• Rosa Glitz: com extrato de rosa mosqueta
• Purple Glam: com extrato de aloe vera

Como usar
Com o rosto limpo e seco, aplique uma camada uniforme, evitando olhos, sobrancelhas e lábios. Deixe secar conforme a embalagem e retire puxando pelas bordas.

Marca: Super Poderes
Conteúdo: 1 sachê de 8 g$d$
  where id = 54 and md5(coalesce(descricao, '')) = '2d8460896c6fb60b25c16418d78c6015';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 54: descrição mudou ou não existe'; end if;

  -- Perfume de Bolsa 15ml - Videlli
  update produtos set marca = coalesce(marca, 'Videlli'), descricao = $d$Seu perfume favorito agora vai com você. Este desodorante colônia de 15 ml cabe em qualquer bolsa e está sempre à mão para renovar a fragrância.

Um charme da Videlli Fragrâncias em tamanho de bolso: dá vontade de escolher um para cada humor.

Por que você vai amar
• Tamanho ideal para a bolsa
• Prático para reaplicar ao longo do dia
• Ótima opção para presentear
• Fragrâncias: Eloée, Good Glow, Fantéss, Delyn e Zarath

Como usar
Aplique no pescoço, no colo e nos pulsos, sem esfregar. Reaplique sempre que quiser. Evite o contato com os olhos.

Marca: Videlli
Conteúdo: 15 ml$d$
  where id = 55 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 55: descrição mudou ou não existe'; end if;

  -- Kit Escalda Pés ZELIÊ – Momento de Cuidado
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Um spa para os pés, sem sair de casa. O Kit Escalda Pés reúne tudo o que você precisa para uma pausa cheia de cuidado.

Montado pela Zeliê com muito carinho, é perfeito para presentear ou para viver o seu próprio momento de bem-estar.

O que vem no kit
• 1 creme hidratante (30 ml)
• 1 esfoliante (30 ml)
• 1 escalda-pés em tubete
• 1 escalda-pés em saquinho
• Esferas para o momento de imersão
• 3 toalhas desidratadas

Como usar
Prepare uma bacia com água morna, com as esferas no fundo e o escalda-pés. Relaxe por alguns minutos, esfolie, enxágue, seque e finalize com o creme hidratante.$d$
  where id = 56 and md5(coalesce(descricao, '')) = 'fdeb6fac89b6dd5b3bc7d16bd9a68601';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 56: descrição mudou ou não existe'; end if;

  -- Caneta Delineadora Pink21 Perfect Finish!
  update produtos set marca = coalesce(marca, 'Pink 21'), descricao = $d$Delineado sem mistério. A caneta Perfect Finish é fácil de segurar e ajuda a criar traços precisos, do discreto ao marcante.

A Pink 21 simplificou o delineado de um jeito que até quem está começando vai gostar.

Por que você vai amar
• Formato de caneta, fácil de manusear
• Traços precisos
• Cor preta

Como usar
Trace uma linha rente aos cílios, do canto interno para o externo, e espere secar. Evite o contato com os olhos.

Marca: Pink 21$d$
  where id = 57 and md5(coalesce(descricao, '')) = '4409f66aa2b0b2d34d64210e6ea4bae4';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 57: descrição mudou ou não existe'; end if;

  -- Delineador Líquido Femme Paris
  update produtos set marca = coalesce(marca, 'Femme Paris'), descricao = $d$Elegância em cada traço. O Delineador Líquido vem em um frasco rosé gold lindo e cria desde linhas delicadas até delineados marcantes.

A Femme Paris entregou sofisticação do frasco ao resultado.

Por que você vai amar
• Aplicador fino
• Cor preta
• Embalagem rosé gold

Como usar
Trace uma linha rente aos cílios, do canto interno para o externo, e espere secar. Evite o contato com os olhos.

Marca: Femme Paris$d$
  where id = 58 and md5(coalesce(descricao, '')) = 'a2d73828b4b52fa3d1606306dfa2bbba';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 58: descrição mudou ou não existe'; end if;

  -- Presilha de Cabelo Flor
  update produtos set marca = coalesce(marca, null), descricao = $d$Um toque tropical para o seu penteado. A Presilha Flor tem pétalas brilhantes em laranja e transforma até o coque mais simples.

Por que você vai amar
• Design em formato de flor
• Acabamento brilhante
• Prende os cabelos com estilo
• Combina com looks leves e coloridos

Como usar
Reúna os cabelos em um coque, torcido ou meio preso e encaixe a presilha para firmar.$d$
  where id = 59 and md5(coalesce(descricao, '')) = 'e37ba0592da61231ce93d7a2448dc74d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 59: descrição mudou ou não existe'; end if;

  -- Pó Translúcido Banana Vivai
  update produtos set marca = coalesce(marca, 'Vivai'), descricao = $d$O toque final que a make pedia. O Pó Translúcido Banana sela a maquiagem e deixa a pele com aparência uniforme e aveludada.

Um queridinho da Vivai para quem gosta de pele bem acabada.

Por que você vai amar
• Ajuda a selar a maquiagem
• Acabamento aveludado
• Pele com aparência mais uniforme

Como usar
Com pincel ou esponja, aplique uma pequena quantidade sobre a maquiagem pronta, principalmente na zona T e abaixo dos olhos. Retire o excesso.

Marca: Vivai$d$
  where id = 60 and md5(coalesce(descricao, '')) = '4aca33a864a2a92e49c5ff8a0a1d9fab';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 60: descrição mudou ou não existe'; end if;

  -- Kit com 3 Lixas de Unha – 9 cm
  update produtos set marca = coalesce(marca, null), descricao = $d$Unhas em dia, com um toque de cor. Este kit traz 3 lixas compactas para ajustar e dar acabamento quando você precisar.

Por que você vai amar
• Compactas e práticas
• Cabem na bolsa e na nécessaire
• Estampa alegre em pink

Como usar
Lixe sempre no mesmo sentido, do canto para o centro da unha, até chegar ao formato desejado.

Conteúdo: 3 lixas de 9 cm$d$
  where id = 61 and md5(coalesce(descricao, '')) = '9b77843b5241b2518b3f0bb986612d01';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 61: descrição mudou ou não existe'; end if;

  -- Kit Lixa e Palito
  update produtos set marca = coalesce(marca, null), descricao = $d$O essencial das unhas em um pacotinho. Lixa e palito juntos, para resolver aquele detalhe em qualquer lugar.

Por que você vai amar
• Conjunto compacto
• Ideal para a nécessaire
• Prático para retoques rápidos

Como usar
Use a lixa para ajustar o formato das unhas e o palito para empurrar as cutículas com delicadeza.

Conteúdo: 1 lixa de 5 cm e 1 palito de madeira de 6,5 cm$d$
  where id = 62 and md5(coalesce(descricao, '')) = '5107fc7d8db8f841bbd5d189bab8401e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 62: descrição mudou ou não existe'; end if;

  -- Lixa Polidora de Unhas – 6 cm
  update produtos set marca = coalesce(marca, null), descricao = $d$O acabamento que faz diferença. A lixa polidora ajuda a uniformizar a superfície e deixa as unhas com aparência mais bonita.

Por que você vai amar
• Ajuda a uniformizar a unha
• Leve e compacta
• Ideal para levar na nécessaire

Como usar
Com a unha limpa e seca, passe a lixa com movimentos suaves, sem forçar.

Conteúdo: 1 lixa de 6 cm$d$
  where id = 63 and md5(coalesce(descricao, '')) = '1cf3873fea951592f68c033ca0e6d78b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 63: descrição mudou ou não existe'; end if;

  -- Tarraxas de Brinco Redondas Reforçadas – 5 Conjuntos
  update produtos set marca = coalesce(marca, null), descricao = $d$Pequenas, discretas e salvadoras. As tarraxas redondas reforçadas ajudam a manter seus brincos no lugar com mais segurança.

Por que você vai amar
• Transparentes e discretas
• Modelo redondo reforçado
• Ideais para reposição

Como usar
Coloque o brinco e encaixe a tarraxa no pino, atrás da orelha, até sentir que ficou firme.

Conteúdo: 5 conjuntos de tarraxas$d$
  where id = 64 and md5(coalesce(descricao, '')) = '4ee7f1427de7de35c1e850eb542d2a85';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 64: descrição mudou ou não existe'; end if;

  -- Óleo Hidratante Cutícula
  update produtos set marca = coalesce(marca, 'Lírio'), descricao = $d$Um carinho para as suas mãos. O Óleo Revitalizador de Cutícula cuida da região e deixa as unhas com aparência mais bonita.

A Lírio reuniu fragrâncias encantadoras nesta linha: lavanda, pêssego, lírio, maçã e manga.

Por que você vai amar
• Auxilia no cuidado diário das cutículas
• Aplicação com pincel
• Prático para levar na bolsa

Como usar
Pincele uma pequena quantidade sobre as cutículas e massageie suavemente. Use de 3 a 4 vezes por semana.

Marca: Lírio
Conteúdo: 1 unidade. A fragrância é enviada conforme a disponibilidade em estoque.$d$
  where id = 65 and md5(coalesce(descricao, '')) = 'bde8a502927f136862567248eb48103e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 65: descrição mudou ou não existe'; end if;

  -- Gel para Sobrancelhas Melu
  update produtos set marca = coalesce(marca, 'Melu'), descricao = $d$Sobrancelhas no lugar, olhar em destaque. O gel ajuda a pentear e alinhar os fios com um acabamento bonito e natural.

Prático, fofo e eficiente, do jeitinho que a Melu sabe fazer.

Por que você vai amar
• Ajuda a alinhar os fios
• Aplicador tipo escovinha
• Acabamento natural

Como usar
Penteie as sobrancelhas com a escovinha, no sentido dos fios, e espere secar.

Marca: Melu$d$
  where id = 66 and md5(coalesce(descricao, '')) = 'ad3d7aabebed272f3033348636e5c98a';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 66: descrição mudou ou não existe'; end if;

  -- Lenço Removedor de Esmaltes Mia Make
  update produtos set marca = coalesce(marca, 'Mia Make'), descricao = $d$Esmalte fora, sem complicação. Os lenços removedores têm fragrância de melancia e tiram o esmalte com rapidez, sem acetona.

Mais uma ideia esperta da Mia Make: tudo em um potinho leve, prático e cheio de charme.

Por que você vai amar
• Não contém acetona
• Fragrância de melancia
• Leve e prático para viagens

Como usar
Pressione o lenço sobre a unha por alguns segundos e deslize até remover o esmalte. Lave as mãos depois do uso.

Marca: Mia Make
Conteúdo: 32 unidades (20 g)$d$
  where id = 67 and md5(coalesce(descricao, '')) = '9d70ec98a65bf3c9bd46c09cc5dbb342';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 67: descrição mudou ou não existe'; end if;

  -- Gloss com Glitter Toque Special – Efeito Brilhante
  update produtos set marca = coalesce(marca, 'Toque Special'), descricao = $d$Brilho que chama atenção. O óleo labial com glitter ilumina os lábios e vem em uma embalagem de gatinho impossível de resistir.

A Toque Special uniu diversão e beleza em um mimo perfeito para a bolsa.

Por que você vai amar
• Partículas de brilho
• Fácil de aplicar
• Cores rosa e roxo

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Toque Special$d$
  where id = 68 and md5(coalesce(descricao, '')) = '03932a8fd39cbbbb37f7c66be1b74dbe';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 68: descrição mudou ou não existe'; end if;

  -- Lip Gloss Glitter Panda – Toque Special
  update produtos set marca = coalesce(marca, 'Toque Special'), descricao = $d$Fofura e brilho na medida. O Lip Gloss Glitter Panda deixa os lábios iluminados, com um visual delicado e divertido.

Um charme da Toque Special que conquista à primeira vista.

Por que você vai amar
• Brilho com partículas de glitter
• Bisnaga prática
• Cores rosa, roxo e laranja

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Toque Special$d$
  where id = 69 and md5(coalesce(descricao, '')) = '25615ccc7711be9d89fa8bc5c5b0b430';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 69: descrição mudou ou não existe'; end if;

  -- Lip Gloss Cenourinha – Genourin Makeup
  update produtos set marca = coalesce(marca, null), descricao = $d$Pequeno, colorido e cheio de graça. O Lip Gloss Cenourinha dá brilho aos lábios e deixa qualquer make mais divertida.

Por que você vai amar
• Brilho delicado
• Embalagem charmosa
• Tamanho ideal para a bolsa

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Conteúdo: 5 ml$d$
  where id = 70 and md5(coalesce(descricao, '')) = '86d4092bb0079181468ef9c62a5395e2';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 70: descrição mudou ou não existe'; end if;

  -- Lip Gloss Holográfico Color Magic Ushas – 13,5 ml
  update produtos set marca = coalesce(marca, 'Ushas'), descricao = $d$Um brilho que muda com a luz. O Lip Gloss Color Magic tem efeito holográfico e deixa os lábios iluminados.

A Ushas trouxe cor e diversão para a nécessaire de quem ama um brilho diferente.

Por que você vai amar
• Efeito holográfico
• Bisnaga prática
• Lindo sozinho ou sobre o batom

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Ushas
Conteúdo: 13,5 ml$d$
  where id = 71 and md5(coalesce(descricao, '')) = '0c1dbb3b7c8787b2a523113447506ced';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 71: descrição mudou ou não existe'; end if;

  -- Batom Glass - Ruby Rose
  update produtos set marca = coalesce(marca, 'Ruby Rose'), descricao = $d$Cor intensa, acabamento impecável. O Batom Líquido Glass tem textura cremosa e valoriza o visual em qualquer ocasião.

Mais um acerto da Ruby Rose, marca que sempre encontra lugar na nossa nécessaire.

Por que você vai amar
• Cor intensa
• Textura cremosa
• Embalagem moderna

Como usar
Aplique do centro para os cantos dos lábios, com uma camada uniforme. Reaplique sempre que quiser.

Marca: Ruby Rose$d$
  where id = 72 and md5(coalesce(descricao, '')) = '20104dce94f407242d7e25f65d54a14b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 72: descrição mudou ou não existe'; end if;

  -- Gloss Stick - Pink 21
  update produtos set marca = coalesce(marca, 'Pink 21'), descricao = $d$Gloss e cuidado em um só bastão. O Gloss Stick desliza fácil e resolve o retoque em segundos, até sem espelho.

Prático, colorido e moderno: a Pink 21 fez dele um item obrigatório na bolsa.

Por que você vai amar
• Formato de bastão
• Fácil de retocar
• Várias tonalidades

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Pink 21$d$
  where id = 73 and md5(coalesce(descricao, '')) = 'cc48c42a367f2de576410d73e28f710e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 73: descrição mudou ou não existe'; end if;

  -- Batom Matte ovo - Beijo de Neve
  update produtos set marca = coalesce(marca, 'Beijo de Neve'), descricao = $d$Matte com muita personalidade. O batom Matte Ovo tem formato compacto e diferente, feito para a bolsa e para chamar atenção.

A Beijo de Neve mostrou que um batom também pode ser divertido.

Por que você vai amar
• Acabamento matte
• Formato compacto
• Tons 01 e 03

Como usar
Aplique do centro para os cantos dos lábios. Para mais definição, use antes um lápis de boca.

Marca: Beijo de Neve$d$
  where id = 74 and md5(coalesce(descricao, '')) = '9fcf85eb26905ac98a936efca3602764';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 74: descrição mudou ou não existe'; end if;

  -- Hidratante - 30ml
  update produtos set marca = coalesce(marca, null), descricao = $d$Hidratação em tamanho mini. Perfeito para a bolsa, a viagem ou para completar um kit com carinho.

Por que você vai amar
• Pele macia e perfumada
• Fácil de levar
• Ótimo para montar presentes

Como usar
Espalhe pelo corpo com a pele limpa e seca, massageando até absorver.

Conteúdo: 30 ml$d$
  where id = 75 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 75: descrição mudou ou não existe'; end if;

  -- Hidratante - 40ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Um cuidado que cabe na bolsa. O hidratante de 40 ml acompanha você no trabalho, na academia e nas viagens.

Por que você vai amar
• Pele macia e perfumada
• Tampa prática
• Ótimo para montar presentes

Como usar
Espalhe pelo corpo com a pele limpa e seca, massageando até absorver.

Conteúdo: 40 ml$d$
  where id = 76 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 76: descrição mudou ou não existe'; end if;

  -- Hidratante - 60ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Hidratação por mais tempo, ainda em tamanho prático. O frasco de 60 ml é o companheiro ideal de viagem.

Por que você vai amar
• Pele macia e perfumada
• Tamanho ideal para viagens
• Ótimo para montar presentes

Como usar
Espalhe pelo corpo com a pele limpa e seca, massageando até absorver.

Conteúdo: 60 ml$d$
  where id = 77 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 77: descrição mudou ou não existe'; end if;

  -- Sabonete Líquido - 30ml
  update produtos set marca = coalesce(marca, null), descricao = $d$Banho gostoso em qualquer lugar. O sabonete líquido de 30 ml é leve e prático para levar com você.

Por que você vai amar
• Limpeza para o corpo
• Ideal para viagens e academia
• Ótimo para montar presentes

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos.

Conteúdo: 30 ml$d$
  where id = 78 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 78: descrição mudou ou não existe'; end if;

  -- Sabonete Líquido - 40ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Seu banho, aonde você for. O sabonete líquido de 40 ml é prático, perfumado e perfeito para a nécessaire.

Por que você vai amar
• Limpeza para o corpo
• Ideal para viagens e academia
• Ótimo para montar presentes

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos.

Conteúdo: 40 ml$d$
  where id = 79 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 79: descrição mudou ou não existe'; end if;

  -- Sabonete Intímo - 30ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Cuidado íntimo na medida para a nécessaire. O frasco de 30 ml é discreto e vai com você a qualquer lugar.

Por que você vai amar
• Tamanho discreto
• Ideal para viagens
• Prático para o dia a dia

Como usar
Use apenas na parte externa, durante o banho, e enxágue bem. Uso externo. Em caso de irritação, suspenda o uso.

Conteúdo: 30 ml$d$
  where id = 80 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 80: descrição mudou ou não existe'; end if;

  -- Sabonete Intimo - 40ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Higiene íntima com praticidade. O frasco de 40 ml é perfeito para ter sempre por perto, em casa ou fora dela.

Por que você vai amar
• Tamanho discreto
• Ideal para viagens
• Prático para o dia a dia

Como usar
Use apenas na parte externa, durante o banho, e enxágue bem. Uso externo. Em caso de irritação, suspenda o uso.

Conteúdo: 40 ml$d$
  where id = 81 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 81: descrição mudou ou não existe'; end if;

  -- Esfoliante - 30ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Pele renovada ao toque. O esfoliante ajuda a remover as células mortas e deixa uma sensação deliciosa de maciez.

Por que você vai amar
• Sensação de pele macia
• Ótimo antes da hidratação
• Bisnaga prática

Como usar
Com a pele molhada, massageie com movimentos circulares suaves e enxágue. Evite o rosto e a pele irritada ou machucada.

Conteúdo: 30 ml$d$
  where id = 82 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 82: descrição mudou ou não existe'; end if;

  -- Shampoo - 60ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Cabelos limpos em qualquer viagem. O shampoo de 60 ml rende mais e continua leve na mala.

Por que você vai amar
• Limpeza para os cabelos
• Tamanho ideal para viagens
• Frasco prático

Como usar
Aplique nos cabelos molhados, massageie o couro cabeludo e enxágue. Evite o contato com os olhos.

Conteúdo: 60 ml$d$
  where id = 83 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 83: descrição mudou ou não existe'; end if;

  -- Shampoo - 30ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$O shampoo que cabe em qualquer nécessaire. Perfeito para a academia, um fim de semana fora ou um kit especial.

Por que você vai amar
• Limpeza para os cabelos
• Tamanho mini
• Frasco prático

Como usar
Aplique nos cabelos molhados, massageie o couro cabeludo e enxágue. Evite o contato com os olhos.

Conteúdo: 30 ml$d$
  where id = 84 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 84: descrição mudou ou não existe'; end if;

  -- Condicionador - 30ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Maciez para os fios, em tamanho de viagem. O condicionador de 30 ml é o par ideal do shampoo.

Por que você vai amar
• Ajuda a desembaraçar os fios
• Tamanho mini
• Frasco prático

Como usar
Depois do shampoo, aplique no comprimento e nas pontas, deixe agir por alguns instantes e enxágue.

Conteúdo: 30 ml$d$
  where id = 85 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 85: descrição mudou ou não existe'; end if;

  -- Creme de pentear - 30ml
  update produtos set marca = coalesce(marca, 'Zeliê'), descricao = $d$Cabelos arrumados em qualquer lugar. O creme para pentear facilita a finalização e cabe na bolsa.

Por que você vai amar
• Facilita pentear os fios
• Tamanho mini
• Frasco prático

Como usar
Aplique uma pequena quantidade no comprimento e nas pontas, com os cabelos úmidos ou secos, e penteie. Não precisa enxaguar.

Conteúdo: 30 ml$d$
  where id = 86 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 86: descrição mudou ou não existe'; end if;

  -- Máscara Facial desidratada - 3 unid
  update produtos set marca = coalesce(marca, null), descricao = $d$Sua máscara facial, do seu jeito. Ela vem compactada e se abre ao ser umedecida, pronta para complementar sua rotina de cuidados.

Por que você vai amar
• Compacta e prática
• Embaladas uma a uma
• Fácil de levar em viagens

Como usar
Umedeça a máscara com água ou com a sua loção facial preferida até expandir, abra com cuidado e aplique sobre o rosto limpo. Retire e descarte.

Conteúdo: 3 unidades$d$
  where id = 87 and md5(coalesce(descricao, '')) = 'bbd762979e7a5a1fd2d3cf5d7de44bee';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 87: descrição mudou ou não existe'; end if;

  -- Lip Gloss Panda – Brilho Labial
  update produtos set marca = coalesce(marca, 'Vivai'), descricao = $d$Brilho e alegria para qualquer make. O Lip Gloss Panda tem embalagem divertida e deixa os lábios iluminados.

Um mimo da Vivai para quem não leva a beleza tão a sério.

Por que você vai amar
• Brilho delicado
• Embalagem divertida
• Prático para a bolsa

Como usar
Aplique sobre os lábios limpos, sozinho ou por cima do batom. Reaplique sempre que quiser.

Marca: Vivai$d$
  where id = 88 and md5(coalesce(descricao, '')) = 'cbbfc7acc2014cf663b4629a26864e0b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 88: descrição mudou ou não existe'; end if;

  -- Kit Mãos de Seda
  update produtos set marca = coalesce(marca, null), descricao = $d$Suas mãos merecem esse mimo. O Kit Mãos de Seda leva esfoliação, hidratação e cuidado com as cutículas para dentro da sua casa.

Reunimos marcas queridas, como Mia Make e Lírio, em um kit charmoso e pronto para presentear.

O que vem no kit
• 1 óleo revitalizador de cutículas Lírio
• 1 creme para mãos Mia Make Essencial, fragrância de abacaxi (40 g)
• 1 esfoliante Zeliê (30 ml)
• 3 toalhas desidratadas

Como usar
Esfolie as mãos com movimentos suaves e enxágue. Seque, aplique o creme e finalize com o óleo nas cutículas.$d$
  where id = 89 and md5(coalesce(descricao, '')) = '68d42b5efdac4a5d1f75c53aa1622b7d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 89: descrição mudou ou não existe'; end if;

  -- Kit SOS Mulher
  update produtos set marca = coalesce(marca, null), descricao = $d$Pronta para qualquer imprevisto. O Kit SOS Mulher reúne pequenos itens que salvam o dia quando a gente menos espera.

Deixe um na bolsa e outro no trabalho: é prático, útil e um presente cheio de cuidado.

O que vem no kit
• 3 lixas de unha
• 10 tarraxas para brincos
• 1 mini pinça
• Protetor íntimo
• Lenço umedecido
• Curativo adesivo
• Toalha desidratada
• Xuxinha de cabelo$d$
  where id = 90 and md5(coalesce(descricao, '')) = '8f9a0fc3ca880c7afb8de745d04e7deb';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 90: descrição mudou ou não existe'; end if;

  -- Kit Manicure
  update produtos set marca = coalesce(marca, null), descricao = $d$Unhas lindas em casa, do começo ao fim. O Kit Manicure junta o essencial para cuidar, lixar e hidratar.

Com produtos da Mia Make e da Lírio, é um convite para transformar o dia da unha em um momento só seu.

O que vem no kit
• Lenço removedor de esmaltes
• Óleo revitalizador de cutículas
• Cortador de unhas
• Lixas de unha
• Palito para unhas

Como usar
Remova o esmalte, corte e lixe as unhas, cuide das cutículas com o palito e finalize com o óleo.$d$
  where id = 91 and md5(coalesce(descricao, '')) = '0660593b2a951132b1023e9e684829a9';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 91: descrição mudou ou não existe'; end if;

  -- Kit Bolsa Essencial
  update produtos set marca = coalesce(marca, null), descricao = $d$Tudo o que a sua bolsa pede. O Kit Bolsa Essencial reúne cuidado, perfume e praticidade para acompanhar você o dia inteiro.

Compacto e cheio de charme, é um mimo certeiro para você ou para alguém especial.

O que vem no kit
• Álcool em gel
• Gloss da Vovó
• Lenço íntimo
• Mini espelho
• Xuxinha de cabelo
• Perfume para bolsa$d$
  where id = 92 and md5(coalesce(descricao, '')) = '8bce3ac3563468a2fa87d7f60f4dac2b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 92: descrição mudou ou não existe'; end if;

  -- Kit SPA Essencial em Casa
  update produtos set marca = coalesce(marca, null), descricao = $d$Seu spa particular, no conforto de casa. O kit cuida do rosto, dos lábios e da região dos olhos em um único momento de relaxamento.

Um convite para desacelerar, perfeito para presentear ou para se mimar.

O que vem no kit
• Máscara facial desidratada
• Máscara para os olhos
• Máscara hidratante labial
• Hidratante
• Toalha desidratada
• Adesivo removedor de cravos

Como usar
Comece com o rosto limpo, use o adesivo no nariz e depois as máscaras. Finalize com o hidratante no corpo.$d$
  where id = 93 and md5(coalesce(descricao, '')) = 'ebf650ccd9921afd129a339326ad48ac';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 93: descrição mudou ou não existe'; end if;

  -- Sabonete em barra
  update produtos set marca = coalesce(marca, null), descricao = $d$Simples, colorido e cheio de charme. O sabonete em barra Puro Vegetal deixa o banho mais gostoso e o banheiro mais bonito.

Por que você vai amar
• Formato redondo e macio na mão
• Cores variadas
• Ótima opção para montar presentes

Como usar
No banho, aplique sobre a pele molhada, massageie até fazer espuma e enxágue. Evite o contato com os olhos.

Conteúdo: 1 unidade. Cor e fragrância conforme a disponibilidade em estoque.$d$
  where id = 94 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 94: descrição mudou ou não existe'; end if;

  -- Kit Daanny - Ritual de Banho Perfumado
  update produtos set marca = coalesce(marca, null), descricao = $d$Um ritual completo para se apaixonar. O Kit Daanny limpa, hidrata e perfuma, tudo na mesma fragrância delicada e marcante.

São três passos com a qualidade Forbelle e Videlli, para sair do banho se sentindo única.

O que vem no kit
• 1 Sabonete Líquido Corporal Daanny (250 ml)
• 1 Loção Desodorante Hidratante Corporal Daanny (240 g)
• 1 Desodorante Colônia Body Splash Daanny (200 ml)

Como usar
No banho, use o sabonete líquido. Com a pele seca, espalhe a loção até absorver e finalize com o body splash.$d$
  where id = 95 and md5(coalesce(descricao, '')) = 'e35fb51868d8221625c5d24086ca83b5';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 95: descrição mudou ou não existe'; end if;

  -- Removedor de cravos
  update produtos set marca = coalesce(marca, null), descricao = $d$Um aliado para a limpeza da pele. O adesivo removedor de cravos acompanha o formato do nariz e é fácil de usar em casa.

Por que você vai amar
• Formato que se ajusta ao nariz
• Prático e rápido
• Complementa sua rotina de skincare

Como usar
Com o rosto limpo, umedeça o nariz e aplique o adesivo. Espere secar conforme a embalagem e retire devagar, das laterais para o centro. Não use sobre pele irritada ou machucada.

Conteúdo: 2 unidades$d$
  where id = 96 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 96: descrição mudou ou não existe'; end if;

  -- Kit Vanilla
  update produtos set marca = coalesce(marca, null), descricao = $d$Para quem ama baunilha do começo ao fim do banho. O Kit Vanilla deixa a pele limpa, hidratada e delicadamente perfumada.

O melhor da linha Vanilla, de Forbelle e Videlli, reunido em um trio dourado e irresistível.

O que vem no kit
• 1 Sabonete Líquido Corporal Vanilla (250 ml)
• 1 Loção Desodorante Hidratante Corporal Vanilla (240 g)
• 1 Body Splash Vanilla (200 ml)

Como usar
No banho, use o sabonete líquido. Com a pele seca, espalhe a loção até absorver e finalize com o body splash.$d$
  where id = 97 and md5(coalesce(descricao, '')) = '31c9e74edc2823c234eea093cf12c8cf';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 97: descrição mudou ou não existe'; end if;

  -- Kit Rica!
  update produtos set marca = coalesce(marca, null), descricao = $d$Porque se cuidar é um luxo possível. O Kit Rica! reúne três produtos para uma rotina completa de banho, hidratação e perfume.

A elegância de Forbelle e Videlli em um presente que impressiona já na embalagem.

O que vem no kit
• 1 Sabonete Líquido Corporal Rica! (250 ml)
• 1 Loção Desodorante Hidratante Corporal Rica! (240 g)
• 1 Body Splash Rica! (200 ml)

Como usar
No banho, use o sabonete líquido. Com a pele seca, espalhe a loção até absorver e finalize com o body splash.$d$
  where id = 98 and md5(coalesce(descricao, '')) = 'fcec6dfff9db3ad25590d77e85c4be0b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 98: descrição mudou ou não existe'; end if;

  -- Kit Good Glow
  update produtos set marca = coalesce(marca, null), descricao = $d$Brilho, cuidado e perfume em dose tripla. O Kit Good Glow completa sua rotina com uma fragrância envolvente e sofisticada.

Forbelle e Videlli juntas em um trio elegante, feito para quem gosta de marcar presença.

O que vem no kit
• 1 Sabonete Líquido Corporal Good Glow (250 ml)
• 1 Loção Desodorante Hidratante Corporal Good Glow (240 g)
• 1 Body Splash Good Glow (200 ml)

Como usar
No banho, use o sabonete líquido. Com a pele seca, espalhe a loção até absorver e finalize com o body splash.$d$
  where id = 99 and md5(coalesce(descricao, '')) = 'c2ba54af7f6cc1a15388a3bd379a8f1d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 99: descrição mudou ou não existe'; end if;

  -- Escalda pés - tubete
  update produtos set marca = coalesce(marca, null), descricao = $d$Desacelere, começando pelos pés. O escalda-pés em tubete transforma uma bacia de água morna em um ritual de descanso.

Por que você vai amar
• Perfeito para o fim do dia
• Tubete charmoso, ótimo para presentear
• Convite para uma pausa só sua

Como usar
Dissolva em uma bacia com água morna, mergulhe os pés e relaxe por alguns minutos. Confira a temperatura da água antes.

Conteúdo: 35 g$d$
  where id = 100 and md5(coalesce(descricao, '')) = '3ee6a5bde6a947307f0d4ab20f14ac97';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 100: descrição mudou ou não existe'; end if;

  -- Escalda pés - saquinho
  update produtos set marca = coalesce(marca, null), descricao = $d$Uma pausa merecida em forma de saquinho. O escalda-pés deixa o seu momento de descanso ainda mais especial.

Por que você vai amar
• Perfeito para o fim do dia
• Porção prática
• Combina com hidratante e esfoliante

Como usar
Coloque em uma bacia com água morna, mergulhe os pés e relaxe por alguns minutos. Confira a temperatura da água antes.

Conteúdo: 35 g$d$
  where id = 101 and md5(coalesce(descricao, '')) = '3ee6a5bde6a947307f0d4ab20f14ac97';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 101: descrição mudou ou não existe'; end if;

  -- Bola de gude - 12 unid
  update produtos set marca = coalesce(marca, null), descricao = $d$O detalhe que completa o escalda-pés. As bolas de gude no fundo da bacia deixam o momento mais gostoso enquanto os pés descansam.

Por que você vai amar
• Reutilizáveis
• Lindas na água
• Complementam o ritual de escalda-pés

Como usar
Coloque as bolinhas no fundo da bacia com água morna e deslize os pés sobre elas, sentada. Mantenha fora do alcance de crianças.

Conteúdo: 12 unidades$d$
  where id = 102 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 102: descrição mudou ou não existe'; end if;

  -- Macaquinho Iris
  update produtos set marca = coalesce(marca, null), descricao = $d$Um look completo em uma peça só. O Macaquinho Iris é preto, com vivos brancos que desenham o decote e valorizam a silhueta.

Detalhes da peça
• Alças cruzadas na frente
• Vivos brancos contrastantes
• Modelagem ajustada ao corpo
• Comprimento de short$d$
  where id = 103 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 103: descrição mudou ou não existe'; end if;

  -- Macaquinho Ana
  update produtos set marca = coalesce(marca, null), descricao = $d$Esportivo e cheio de atitude. O Macaquinho Ana tem frente única, costas abertas e listras laterais que alongam o visual.

Detalhes da peça
• Frente única com decote arredondado
• Costas abertas
• Listras brancas nas laterais
• Abertura lateral na barra
• Textura canelada$d$
  where id = 104 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 104: descrição mudou ou não existe'; end if;

  -- Conjunto Short e Saia
  update produtos set marca = coalesce(marca, null), descricao = $d$Delicado para treinar, lindo para passear. O conjunto rosa bebê une top e saia com acabamento branco, em um visual leve e feminino.

Detalhes da peça
• Top com decote quadrado e alças largas
• Costas com decote arredondado
• Saia rodada com fenda
• Cós branco
• Textura canelada$d$
  where id = 105 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 105: descrição mudou ou não existe'; end if;

  -- Calça Flare
  update produtos set marca = coalesce(marca, null), descricao = $d$Um clássico que nunca sai de moda. A Calça Flare preta é justa em cima, aberta na barra e combina com tudo.

Detalhes da peça
• Modelagem flare
• Cor preta, fácil de combinar
• Vai do treino ao passeio$d$
  where id = 106 and md5(coalesce(descricao, '')) = 'd41d8cd98f00b204e9800998ecf8427e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 106: descrição mudou ou não existe'; end if;

  -- Pijama Clássico Conforto
  update produtos set marca = coalesce(marca, null), descricao = $d$Vermelho que encanta, conforto que fica. O Pijama Clássico Conforto tem decote transpassado e detalhes em azul-marinho.

Um conjunto para descansar com conforto e se sentir bonita até na hora de dormir.

Detalhes da peça
• Tecido leve e confortável
• Blusa de manga curta com botão frontal
• Dois bolsos na frente
• Acabamento contrastante em azul-marinho
• Short com cós elástico$d$
  where id = 107 and md5(coalesce(descricao, '')) = '802e99e0d896633d6e1feb6b52b917c1';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 107: descrição mudou ou não existe'; end if;

  -- Pijama Poá Elegance – Azul-Marinho
  update produtos set marca = coalesce(marca, null), descricao = $d$Um clássico que nunca perde a graça. O Pijama Poá Elegance combina azul-marinho e bolinhas brancas em um conjunto longo e charmoso.

Perfeito para noites tranquilas, manhãs preguiçosas e também para presentear.

Detalhes da peça
• Blusa de manga longa com decote em V
• Fechamento frontal por botões
• Calça comprida com cós elástico
• Barra ajustada nos tornozelos$d$
  where id = 108 and md5(coalesce(descricao, '')) = 'f931a5edd731aa9dee526728e5e2106e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 108: descrição mudou ou não existe'; end if;

  -- Pijama Lilás Delicadeza
  update produtos set marca = coalesce(marca, null), descricao = $d$Leveza em tom de lilás. O Pijama Lilás Delicadeza tem vivos roxos que desenham a peça com muita feminilidade.

Daqueles pijamas que deixam os momentos em casa muito mais gostosos.

Detalhes da peça
• Blusa de manga curta com decote transpassado
• Fechamento por botão
• Dois bolsos frontais
• Vivo contrastante roxo
• Short com cós elástico e bolsos traseiros$d$
  where id = 109 and md5(coalesce(descricao, '')) = '02cde058548027cf7196421a1e0318b0';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 109: descrição mudou ou não existe'; end if;

  -- Pijama Flor de Lis
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Romântico do decote à barra. O Pijama Flor de Lis mistura listras delicadas, florzinhas e detalhes em renda.

A Hemy sabe o segredo: conforto de ficar em casa com visual de quem se arrumou.

Detalhes da peça
• Blusa com decote em V
• Mangas 3/4 com renda
• Bermuda com cós elástico
• Bolsos laterais
• Renda na barra

Marca: Hemy$d$
  where id = 110 and md5(coalesce(descricao, '')) = '186c09ddb650f362f87e45b033cc1bf3';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 110: descrição mudou ou não existe'; end if;

  -- Pijama Encanto de Pássaros
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Pássaros em pleno voo sobre um coral vibrante. O Pijama Encanto de Pássaros é alegre, leve e cheio de personalidade.

Um conjunto para descansar com conforto e se sentir bonita até na hora de dormir.

Detalhes da peça
• Blusa de manga curta com botão frontal
• Dois bolsos na frente
• Vivos em vermelho
• Short com cós elástico$d$
  where id = 111 and md5(coalesce(descricao, '')) = 'bdd4e34b2279a914838b2af5e9546c83';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 111: descrição mudou ou não existe'; end if;

  -- Pijama Poá Elegante
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Preto, branco e muito charme. O Pijama Poá Elegante aposta nas bolinhas com detalhes contrastantes para um visual sofisticado.

Mais um modelo encantador da Hemy, com aquele capricho que aparece nos detalhes.

Detalhes da peça
• Blusa de manga longa com gola e botões
• Bolsos com acabamento contrastante
• Punhos em poá invertido
• Calça comprida com cós elástico

Marca: Hemy$d$
  where id = 112 and md5(coalesce(descricao, '')) = '7b31fcf7058013e5997cc96593b56414';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 112: descrição mudou ou não existe'; end if;

  -- Pijama Encanto Coral
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$O mesmo encanto dos pássaros, agora com calça comprida. O Pijama Encanto Coral tem detalhes em vermelho e muita leveza.

Perfeito para noites tranquilas, manhãs preguiçosas e também para presentear.

Detalhes da peça
• Blusa de manga curta com botão frontal
• Dois bolsos na frente
• Vivos em vermelho
• Calça comprida com cós elástico$d$
  where id = 113 and md5(coalesce(descricao, '')) = '6ff247ea317d3b16e5ee9f14c41f6da8';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 113: descrição mudou ou não existe'; end if;

  -- Pijama Doce Charme – Rosa Listrado
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Doce como o nome. O Pijama Doce Charme tem listras em rosa e branco, vivos em pink e um laço que é puro romance.

É o tipo de pijama que faz a gente virar fã da Hemy: bonito, gostoso e fácil de usar.

Detalhes da peça
• Blusa com amarração frontal
• Mangas com vivo pink
• Bolso na frente
• Short com lacinhos nas laterais

Marca: Hemy$d$
  where id = 114 and md5(coalesce(descricao, '')) = 'dc1e1197ad9dff2280d6c2bdc5289620';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 114: descrição mudou ou não existe'; end if;

  -- Pijama Clássico Branco
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$A elegância do branco com um toque dourado. O Pijama Clássico Branco é sofisticado na medida para os momentos de descanso.

A delicadeza da Hemy está em cada acabamento, do decote à barra.

Detalhes da peça
• Blusa de manga curta com gola
• Vivos dourados
• Dois bolsos frontais
• Fechamento por botão
• Short com cós elástico

Marca: Hemy$d$
  where id = 115 and md5(coalesce(descricao, '')) = 'dee0ec44b45ef086bd02dcbe1b93ae22';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 115: descrição mudou ou não existe'; end if;

  -- Pijama Short Conforto – Pink Poá
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Pink, poá e alegria. O Pijama Short Conforto é vibrante, confortável e impossível de passar despercebido.

Com a assinatura da Hemy, até uma noite em casa fica especial.

Detalhes da peça
• Blusa transpassada com amarração lateral
• Manga curta
• Short com vivo branco
• Laço branco no cós

Marca: Hemy$d$
  where id = 116 and md5(coalesce(descricao, '')) = '6ee95f9b5feb8ccf6aa73ca5f412cad0';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 116: descrição mudou ou não existe'; end if;

  -- Pijama Belle
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Um raio de sol para dormir. O Pijama Belle é amarelo, com vivos em lilás e aquele corte clássico que todo mundo ama.

A Hemy caprichou: dá gosto de vestir e dá pena de tirar.

Detalhes da peça
• Blusa de manga longa com gola
• Fechamento frontal por botões
• Punhos com abertura
• Vivos em lilás
• Short com bolsos laterais

Marca: Hemy$d$
  where id = 117 and md5(coalesce(descricao, '')) = 'f96aaf2d6c5cfed26f5a7610ed7506b4';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 117: descrição mudou ou não existe'; end if;

  -- Pijama Folhagem
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Frescor tropical para as suas noites. O Pijama Folhagem combina verde, rosa e folhas delicadas em um conjunto leve e feminino.

A Hemy sabe o segredo: conforto de ficar em casa com visual de quem se arrumou.

Detalhes da peça
• Blusa transpassada com decote em V
• Amarração lateral ajustável
• Manga curta
• Short com cós elástico e laço
• Vivo contrastante

Marca: Hemy$d$
  where id = 118 and md5(coalesce(descricao, '')) = 'f13f9d49b5b83eca00a72eca085ea267';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 118: descrição mudou ou não existe'; end if;

  -- Pijama Verde Esmeralda
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Uma joia em forma de pijama. O Verde Esmeralda une a cor intensa a detalhes em azul-marinho, com muita elegância.

Mais um modelo encantador da Hemy, com aquele capricho que aparece nos detalhes.

Detalhes da peça
• Blusa de manga curta com gola
• Fechamento frontal por botões
• Bolsos funcionais
• Short com cós elástico e bolsos laterais
• Laço azul-marinho

Marca: Hemy$d$
  where id = 119 and md5(coalesce(descricao, '')) = '6d89ce31b9a20cfb6a6d5ff553cd156b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 119: descrição mudou ou não existe'; end if;

  -- Pijama Poá Bordô
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Delicado e cheio de personalidade. O Pijama Poá Bordô traz microbolinhas e lacinhos claros que fazem toda a diferença.

É o tipo de pijama que faz a gente virar fã da Hemy: bonito, gostoso e fácil de usar.

Detalhes da peça
• Blusa de alças largas com decote drapeado
• Lacinhos nas alças
• Short com cós elástico
• Faixa clara nas laterais

Marca: Hemy$d$
  where id = 120 and md5(coalesce(descricao, '')) = 'e366deaf97bfddfef394cbfdc24eeed9';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 120: descrição mudou ou não existe'; end if;

  -- Pijama Elegance Noir
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Pretinho nada básico. O Pijama Elegance Noir tem acabamentos em renda que deixam o conjunto sofisticado e muito feminino.

A delicadeza da Hemy está em cada acabamento, do decote à barra.

Detalhes da peça
• Blusa de manga curta com decote em V
• Detalhes em renda
• Short com bolsos e cós elástico
• Laço no cós

Marca: Hemy$d$
  where id = 121 and md5(coalesce(descricao, '')) = 'ecfc3882e7683f6ffcd3513760bbefc8';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 121: descrição mudou ou não existe'; end if;

  -- Pijama Classic Vermelho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Vermelho clássico, com renda e romantismo. O Pijama Classic Vermelho é para quem ama peças delicadas e marcantes.

Com a assinatura da Hemy, até uma noite em casa fica especial.

Detalhes da peça
• Blusa de manga curta com gola
• Fechamento frontal por botões
• Renda nas mangas e na barra
• Short com cós elástico e laço

Marca: Hemy$d$
  where id = 122 and md5(coalesce(descricao, '')) = 'f119f23c11495bd12a09d760c253860c';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 122: descrição mudou ou não existe'; end if;

  -- Pijama Floral Azul
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Um jardim em tons de azul. O Pijama Floral Azul combina flores delicadas com faixas contrastantes em um conjunto longo e elegante.

Daqueles pijamas que deixam os momentos em casa muito mais gostosos.

Detalhes da peça
• Blusa de manga longa com decote em V
• Faixas contrastantes nas mangas
• Punhos e barra em azul
• Calça comprida com cós elástico$d$
  where id = 123 and md5(coalesce(descricao, '')) = '6706c64199016a4280e83f7ce1f1a9b9';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 123: descrição mudou ou não existe'; end if;

  -- Pijama Charme & Conforto – Azul Marinho
  update produtos set marca = coalesce(marca, 'Gissely'), descricao = $d$Moderno na estampa, romântico na renda. O Pijama Charme & Conforto tem fundo azul-marinho e detalhes em branco.

A Gissely uniu conforto e romantismo em um conjunto que dá gosto de vestir.

Detalhes da peça
• Blusa de manga longa com decote em V
• Renda branca no busto e nos punhos
• Lacinhos delicados
• Calça pescador com cós elástico

Marca: Gissely$d$
  where id = 124 and md5(coalesce(descricao, '')) = 'e85e07561d6426b5d9b6b59defdc3a41';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 124: descrição mudou ou não existe'; end if;

  -- Pijama Floral Turquesa
  update produtos set marca = coalesce(marca, null), descricao = $d$Flores brancas sobre um turquesa encantador. O Pijama Floral Turquesa é moderno, elegante e cheio de charme.

Perfeito para noites tranquilas, manhãs preguiçosas e também para presentear.

Detalhes da peça
• Blusa de manga longa com decote em V
• Faixas em azul-marinho
• Short com cós elástico
• Laço no cós$d$
  where id = 125 and md5(coalesce(descricao, '')) = 'f01dd0a3da97b2676af5d7a0153a7caf';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 125: descrição mudou ou não existe'; end if;

  -- Pijama Jardim Tropical – Verde
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Pássaros, flores e renda. O Pijama Jardim Tropical é um verde alegre com um toque de romantismo em cada detalhe.

Daqueles pijamas que deixam os momentos em casa muito mais gostosos.

Detalhes da peça
• Blusa de manga longa com decote em V
• Renda no busto e nos punhos
• Lacinhos delicados
• Calça pescador com cós elástico$d$
  where id = 126 and md5(coalesce(descricao, '')) = '1f114d116b895e2ec8aae7e60b6b2b7f';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 126: descrição mudou ou não existe'; end if;

  -- Pijama Jardim Encantado
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Para quem quer dormir entre flores. O Pijama Jardim Encantado tem fundo verde-claro, estampa rosa e acabamentos em roxo.

Um conjunto para descansar com conforto e se sentir bonita até na hora de dormir.

Detalhes da peça
• Blusa de manga longa com gola
• Fechamento frontal por botões
• Gola, punhos e barra contrastantes
• Calça com cós elástico$d$
  where id = 127 and md5(coalesce(descricao, '')) = '5e9be4dec6d2e801328bd113c700c69d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 127: descrição mudou ou não existe'; end if;

  -- Pijama Verde Serene
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Sofisticação em verde-oliva. O Pijama Verde Serene tem acabamento em verde-escuro e um laço delicado no decote.

Perfeito para noites tranquilas, manhãs preguiçosas e também para presentear.

Detalhes da peça
• Blusa de manga curta com decote em V
• Amarração frontal e botões
• Calça comprida com cós elástico
• Bolsos laterais$d$
  where id = 128 and md5(coalesce(descricao, '')) = 'ca31035e131cbd438870803d78128232';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 128: descrição mudou ou não existe'; end if;

  -- Pijama Cropped Aquarela
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Como uma pintura em aquarela. Este pijama cropped mistura rosa, azul e lilás em um visual leve e moderno.

A Hemy caprichou: dá gosto de vestir e dá pena de tirar.

Detalhes da peça
• Blusa cropped de manga longa
• Short com cós elástico
• Franzido ajustável nas laterais

Marca: Hemy$d$
  where id = 130 and md5(coalesce(descricao, '')) = '8a18711bd0d3708d3e37fcdfc96cdc67';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 130: descrição mudou ou não existe'; end if;

  -- Pijama Flamingo Chic
  update produtos set marca = coalesce(marca, null), descricao = $d$Romântico e moderno ao mesmo tempo. O Pijama Flamingo Chic tem fundo vermelho vibrante e florzinhas em tons de rosa.

Daqueles pijamas que deixam os momentos em casa muito mais gostosos.

Detalhes da peça
• Blusa de manga longa
• Estampa floral delicada
• Short com cós elástico
• Franzido ajustável nas laterais$d$
  where id = 131 and md5(coalesce(descricao, '')) = '8d0262363536fd764a1fee8caa0fdf19';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 131: descrição mudou ou não existe'; end if;

  -- Pijama Poá
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Verde, bolinhas e elegância. O Pijama Poá tem corte clássico, vivos escuros e um laço que completa o charme.

Um conjunto para descansar com conforto e se sentir bonita até na hora de dormir.

Detalhes da peça
• Blusa de manga longa com gola
• Fechamento frontal por botões
• Bolsos na frente
• Short com cós elástico e laço$d$
  where id = 132 and md5(coalesce(descricao, '')) = '9f0851a89138dc914f582f5a17f5facd';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 132: descrição mudou ou não existe'; end if;

  -- Pijama Poá Verde Menta
  update produtos set marca = coalesce(marca, null), descricao = $d$Suave como uma noite tranquila. O Pijama Poá Verde Menta une bolinhas brancas e renda em um conjunto muito feminino.

Perfeito para noites tranquilas, manhãs preguiçosas e também para presentear.

Detalhes da peça
• Blusa de alças finas com decote em V
• Renda branca no decote
• Calça pescador com cós elástico
• Barra com renda floral$d$
  where id = 133 and md5(coalesce(descricao, '')) = '667524033e1fc9edf9ce55a61c8ad874';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 133: descrição mudou ou não existe'; end if;

  -- Pijama Feminino Rosa Elegance
  update produtos set marca = coalesce(marca, null), descricao = $d$Uma cor só, muita presença. O Pijama Rosa Elegance tem corte clássico e um lacinho delicado na barra.

Daqueles pijamas que deixam os momentos em casa muito mais gostosos.

Detalhes da peça
• Blusa de manga longa com gola
• Fechamento frontal por botões
• Calça comprida com cós confortável
• Laço decorativo na barra$d$
  where id = 134 and md5(coalesce(descricao, '')) = 'ee3b76404d251f813cd58c17cd43ca18';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 134: descrição mudou ou não existe'; end if;

  -- Pijama Feminino Oncinha Pink
  update produtos set marca = coalesce(marca, null), descricao = $d$Para dormir com atitude. O Pijama Oncinha Pink mistura animal print, renda preta e lacinhos em um conjunto marcante.

Um conjunto para descansar com conforto e se sentir bonita até na hora de dormir.

Detalhes da peça
• Blusa de manga longa com decote em V
• Renda preta no busto e nos punhos
• Lacinhos decorativos
• Calça pescador com cós elástico$d$
  where id = 135 and md5(coalesce(descricao, '')) = '146a66ba33a4f4ffc43ed89130c38265';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 135: descrição mudou ou não existe'; end if;

  -- Kit Autocuidado Framboesa
  update produtos set marca = coalesce(marca, null), descricao = $d$Alegre e delicado, do perfume ao último detalhe. O Kit Autocuidado Framboesa é um abraço em forma de presente.

A estrela é o body splash da Forbelle, uma fragrância gostosa de usar todos os dias, acompanhada de mimos escolhidos a dedo.

O que vem no kit
• 1 Body Splash Framboesa Forbelle (200 ml)
• 1 balm labial morango
• 3 sabonetes Puro Vegetal (fragrância conforme a disponibilidade)
• 3 toalhas desidratadas$d$
  where id = 136 and md5(coalesce(descricao, '')) = 'de7432ff700eea3daf9db6ebb9210abe';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 136: descrição mudou ou não existe'; end if;

  -- Kit Autocuidado Uva
  update produtos set marca = coalesce(marca, null), descricao = $d$Doce e divertido, como um bom presente deve ser. O Kit Autocuidado Uva transforma a rotina em momentos de carinho.

A estrela é o body splash da Forbelle, uma fragrância gostosa de usar todos os dias, acompanhada de mimos escolhidos a dedo.

O que vem no kit
• 1 Body Splash Uva Forbelle (200 ml)
• 1 balm labial morango
• 1 sabonete Puro Vegetal (fragrância conforme a disponibilidade)
• 3 toalhas desidratadas$d$
  where id = 137 and md5(coalesce(descricao, '')) = '3c90ce60b81bde77a2d856e27eb848e3';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 137: descrição mudou ou não existe'; end if;

  -- Kit Autocuidado Lichia
  update produtos set marca = coalesce(marca, null), descricao = $d$Delicado, fresco e elegante. O Kit Autocuidado Lichia é para quem gosta de perfume suave e pequenos mimos.

A estrela é o body splash da Forbelle, uma fragrância gostosa de usar todos os dias, acompanhada de mimos escolhidos a dedo.

O que vem no kit
• 1 Body Splash Lichia Forbelle (200 ml)
• 1 balm labial morango
• 1 sabonete Puro Vegetal (fragrância conforme a disponibilidade)
• 3 toalhas desidratadas$d$
  where id = 138 and md5(coalesce(descricao, '')) = '1dee34078663b1bf72a8ec74e31538bf';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 138: descrição mudou ou não existe'; end if;

  -- Kit Autocuidado Romã
  update produtos set marca = coalesce(marca, null), descricao = $d$Marcante e envolvente. O Kit Autocuidado Romã é o presente certo para mulheres cheias de personalidade.

A estrela é o body splash da Forbelle, uma fragrância gostosa de usar todos os dias, acompanhada de mimos escolhidos a dedo.

O que vem no kit
• 1 Body Splash Romã Forbelle (200 ml)
• 1 balm labial morango
• 1 sabonete Puro Vegetal (fragrância conforme a disponibilidade)
• 3 toalhas desidratadas$d$
  where id = 139 and md5(coalesce(descricao, '')) = '7f8657f729f1b7cbf334929a7a518d18';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 139: descrição mudou ou não existe'; end if;

  -- Kit Autocuidado Mirtilo
  update produtos set marca = coalesce(marca, null), descricao = $d$Um toque de fruta e muito carinho. O Kit Autocuidado Mirtilo deixa o dia a dia mais leve e perfumado.

A estrela é o body splash da Forbelle, uma fragrância gostosa de usar todos os dias, acompanhada de mimos escolhidos a dedo.

O que vem no kit
• 1 Body Splash Mirtilo Forbelle (200 ml)
• 1 balm labial morango
• 1 sabonete Puro Vegetal (fragrância conforme a disponibilidade)
• 3 toalhas desidratadas$d$
  where id = 140 and md5(coalesce(descricao, '')) = '6acbb2b94f0a003820a6441a9936c738';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 140: descrição mudou ou não existe'; end if;

  -- Kit Autocuidado Cereja
  update produtos set marca = coalesce(marca, null), descricao = $d$Vibrante, feminino e pronto para encantar. O Kit Autocuidado Cereja reúne perfume e cuidado em um só presente.

A estrela é o body splash da Forbelle, uma fragrância gostosa de usar todos os dias, acompanhada de mimos escolhidos a dedo.

O que vem no kit
• 1 Body Splash Cereja Forbelle (200 ml)
• 1 balm labial morango
• 1 sabonete Puro Vegetal (fragrância conforme a disponibilidade)
• 3 toalhas desidratadas$d$
  where id = 141 and md5(coalesce(descricao, '')) = 'ff7a512a81a58ffbcc3ede683463a60b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 141: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Âncoras Náuticas
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Todas a bordo para o mundo dos sonhos! O Pijama Âncoras Náuticas traz coral, marinho e branco em uma estampa divertida.

A Hemy cuida dos detalhes que as pequenas adoram, sem esquecer do conforto.

Detalhes da peça
• Blusa de manga curta com babados
• Amarração na frente
• Short com cós elástico e laço
• Babados na barra

Marca: Hemy$d$
  where id = 142 and md5(coalesce(descricao, '')) = '44f683f54a468853be825de3e7ad948f';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 142: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Jardim Encantado
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Um jardim colorido para a hora de dormir. Flores vivas e bolinhas brancas brilham sobre o fundo preto.

Um encanto da Hemy para deixar a hora de dormir muito mais divertida.

Detalhes da peça
• Blusa de manga curta com botões
• Amarração na frente
• Short com cós elástico e laço
• Babados na barra

Marca: Hemy$d$
  where id = 143 and md5(coalesce(descricao, '')) = '60e8fc85d7e659b9035a313beed8d242';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 143: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Margaridas de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Margaridas, corações e muita doçura. Este pijama verde deixa a noite mais alegre em cada detalhe.

Com o capricho da Hemy, vira o pijama preferido logo na primeira noite.

Detalhes da peça
• Blusa de manga curta com gola e botões
• Vivos brancos
• Short com cós elástico e laço
• Estampa de margaridas e corações

Marca: Hemy$d$
  where id = 144 and md5(coalesce(descricao, '')) = 'aae9e3a4241080b28f18b76e5fb72c24';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 144: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Xadrez de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Xadrez colorido para sonhar bonito. Rosa, lilás, laranja e branco se encontram em um conjunto alegre e charmoso.

A Hemy entende de noites felizes: fofura e conforto no mesmo conjunto.

Detalhes da peça
• Blusa de manga curta com botões
• Gola com acabamento em roxo
• Short com cós confortável
• Bolsos laterais
• Laço na cintura

Marca: Hemy$d$
  where id = 145 and md5(coalesce(descricao, '')) = '6513f5aa07a054a229db4c149b0035ed';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 145: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Paris de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Boa noite, Paris! Pequenas Torres Eiffel em tons de rosa levam um toque parisiense para a hora de dormir.

Feito com o carinho da Hemy para embalar bons sonhos.

Detalhes da peça
• Blusa de manga curta com gola e botões
• Vivos em pink
• Short com cós elástico e laço
• Babados na barra

Marca: Hemy$d$
  where id = 146 and md5(coalesce(descricao, '')) = 'fac536a21c9cde977909d9e0a65c28e0';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 146: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Flores de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Florzinhas brancas em um roxo encantador. Delicado e cheio de graça, é um pijama para sonhar acordada.

A Hemy cuida dos detalhes que as pequenas adoram, sem esquecer do conforto.

Detalhes da peça
• Blusa de manga curta com decote em V
• Laço decorativo na frente
• Short com cós confortável
• Lacinhos brancos nas laterais
• Babados na barra

Marca: Hemy$d$
  where id = 147 and md5(coalesce(descricao, '')) = '859ff1bf5142cf37a5b427b730655dde';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 147: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Estrelinhas de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Um céu de estrelinhas para dormir bem. O vermelho vibrante ganha estrelas brancas, laços e babados.

Um encanto da Hemy para deixar a hora de dormir muito mais divertida.

Detalhes da peça
• Blusa de manga curta levemente bufante
• Laço decorativo na frente
• Short com bolsos laterais
• Lacinho branco na cintura
• Babados na barra

Marca: Hemy$d$
  where id = 148 and md5(coalesce(descricao, '')) = '195fe0de34b4141ddb734b3559fd59c8';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 148: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Bolinhas de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Carinhas sorridentes para noites felizes. Este conjunto pink é pura fofura e diversão.

Com o capricho da Hemy, vira o pijama preferido logo na primeira noite.

Detalhes da peça
• Blusa de manga curta com babados
• Laço decorativo na frente
• Short com cós confortável e bolso
• Lacinho branco na cintura

Marca: Hemy$d$
  where id = 149 and md5(coalesce(descricao, '')) = '4fecb5168725351a6cef7c4d8f82d024';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 149: descrição mudou ou não existe'; end if;

  -- Camisola Infantil Renda de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Delicadeza de princesa. A Camisola Renda de Sonho é lilás, com alças de amarrar e detalhes em renda branca.

A Hemy entende de noites felizes: fofura e conforto no mesmo conjunto.

Detalhes da peça
• Alças ajustáveis com laços
• Decote em V
• Renda branca
• Babado na barra

Marca: Hemy$d$
  where id = 150 and md5(coalesce(descricao, '')) = '20c58098cfb88b8748db48bcbaba71da';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 150: descrição mudou ou não existe'; end if;

  -- Camisola Infantil Rosa de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Rosa, leve e soltinha. A Camisola Rosa de Sonho deixa a pequena livre para brincar, descansar e sonhar.

Feito com o carinho da Hemy para embalar bons sonhos.

Detalhes da peça
• Tecido de toque suave
• Alças finas
• Franzido na parte superior
• Modelagem soltinha
• Babado na barra

Marca: Hemy$d$
  where id = 151 and md5(coalesce(descricao, '')) = '9c00cd9052275d9a079eb48b0c8d903e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 151: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Listras de Sonho
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Listras cheias de sol. O amarelo e o branco deixam este conjunto alegre e delicado.

A Hemy cuida dos detalhes que as pequenas adoram, sem esquecer do conforto.

Detalhes da peça
• Blusa de manga curta com botões
• Amarração no decote
• Short com cintura em elástico e laço
• Viés amarelo

Marca: Hemy$d$
  where id = 152 and md5(coalesce(descricao, '')) = 'eaffc96f4e6e6bc1e066d839bad1f7cf';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 152: descrição mudou ou não existe'; end if;

  -- Macacão Infantil Amiguinhos Divertidos
  update produtos set marca = coalesce(marca, null), descricao = $d$Bichinhos, balões e muita diversão. O Macacão Amiguinhos Divertidos é confortável e cheio de fofura.

Para dormir, brincar e aproveitar o dia em casa com todo o conforto.

Detalhes da peça
• Tecido leve e confortável
• Alças com laços
• Fechamento frontal em zíper
• Bolsos na frente
• Barra com elástico e lacinhos$d$
  where id = 153 and md5(coalesce(descricao, '')) = 'de691a975cc460221d887370eed939b0';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 153: descrição mudou ou não existe'; end if;

  -- Pijama Rosa Encanto
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Pink com um toque de marinho. O Pijama Rosa Encanto é delicado, confortável e perfeito para noites tranquilas.

Um encanto da Hemy para deixar a hora de dormir muito mais divertida.

Detalhes da peça
• Blusa de manga curta com botões
• Amarração delicada no decote
• Acabamento em azul-marinho
• Short com cós elástico

Marca: Hemy$d$
  where id = 154 and md5(coalesce(descricao, '')) = '9c8c0e5b29a9c377e0c4c375bb726f30';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 154: descrição mudou ou não existe'; end if;

  -- Pijama Feminino Floral Pink
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Um campo de flores em fundo pink. Alegre e delicado, este conjunto deixa a hora de dormir muito mais bonita.

Com o capricho da Hemy, vira o pijama preferido logo na primeira noite.

Detalhes da peça
• Blusa de manga curta com botões
• Estampa floral em branco, amarelo e azul
• Short com cós elástico

Marca: Hemy$d$
  where id = 155 and md5(coalesce(descricao, '')) = '4bcb478c5793caa98aedf0907fe6225e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 155: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Listrado Azul
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Listras azuis, leves como um céu claro. Um conjunto delicado para noites tranquilas e bons sonhos.

A Hemy entende de noites felizes: fofura e conforto no mesmo conjunto.

Detalhes da peça
• Blusa de manga curta com botões
• Amarração delicada na frente
• Short soltinho com cós elástico
• Laço em cetim

Marca: Hemy$d$
  where id = 156 and md5(coalesce(descricao, '')) = '73cb2c06d2596b508eb892b0b2695638';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 156: descrição mudou ou não existe'; end if;

  -- Pijama Infantil Âncoras
  update produtos set marca = coalesce(marca, 'Hemy'), descricao = $d$Rumo aos bons sonhos! Âncoras em azul e turquesa navegam sobre o azul-marinho deste conjunto cheio de charme.

Feito com o carinho da Hemy para embalar bons sonhos.

Detalhes da peça
• Blusa de manga curta com gola e botões
• Viés azul
• Short com cós elástico
• Lacinho decorativo

Marca: Hemy$d$
  where id = 157 and md5(coalesce(descricao, '')) = '3105a674c69232d38df1dd79a47bc9e1';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'produto 157: descrição mudou ou não existe'; end if;

end $sql$;
