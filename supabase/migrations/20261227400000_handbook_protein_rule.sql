-- Handbook, chapter Protein (27): one sentence now says what plan engine 3.14 does (2.2 g per kg for experienced lifters only,
-- and never more than a person's food can bring). A replacement of that sentence, nothing else; it fails when the sentence is
-- not there, so it can never half-apply. The book's source, data/handbook_book/27-protein.md, carries the same words.
-- Order at release: with the generate-plan deploy of engine 3.14. Not clinician-reviewed.
do $lvl$
declare
  was constant text := 'Levlofit sets most plans at 1.6 g per kg, and 2.2 g per kg for experienced lifters who are cutting or recomposing and for anyone on a hard cut. From a BMI of 30, it counts the weight at BMI 30 for your height.';
  now_says constant text := 'Levlofit aims for 1.6 g per kg in most plans, and 2.2 g per kg for experienced lifters who are cutting or recomposing. It never sets more than your own food can bring inside your calories, so on a small day your target can be lower. From a BMI of 30, it counts the weight at BMI 30 for your height.';
begin
  update public.handbook_chapters
     set body_md = replace(body_md, was, now_says),
         blocks = replace(blocks::text, was, now_says)::jsonb
   where slug = 'protein' and position(was in body_md) > 0 and position(was in blocks::text) > 0;
  if not found then
    raise exception 'handbook chapter protein: the old sentence was not found';
  end if;
end
$lvl$;
