import { Args, Command } from '@oclif/core';
import { GraphQLClient } from 'graphql-request';
import { AslLexTranslator } from '../../entry_translator/asllex';
import { SemasignTranslator } from '../../entry_translator/semasign';
import { SignificaTranslator } from '../../entry_translator/significa';
import { getSdk } from '../../graphql/graphql';
import { sharedFlags } from '../../shared';

export default class UpdateLexiconEntries extends Command {
  static LEXICON_TYPES = {
    'asl-lex': AslLexTranslator,
    'semasign': SemasignTranslator,
    'significa': SignificaTranslator
  };

  static description = 'Update list of Lexicon entries from a file';

  static flags = {
    ...sharedFlags
  };

  static args = {
    lexicon: Args.string({
      name: 'lexicon',
      required: true,
      description: 'ID of the Lexicon to upload against'
    }),
    entryFile: Args.file({
      name: 'entryFile',
      required: true,
      description: 'File containing the lexicon entries to upload'
    }),
    lexiconType: Args.string({
      name: 'lexiconType',
      required: true,
      description: 'The type of lexicon entry data, determines how to parse the provided file',
      options: Object.keys(this.LEXICON_TYPES)
    })
  };

  async run(): Promise<void> {
    const { flags, args } = await this.parse(UpdateLexiconEntries);

    // Determine the correct translator and parse the provided file
    const Translator =
      UpdateLexiconEntries.LEXICON_TYPES[args.lexiconType as keyof typeof UpdateLexiconEntries.LEXICON_TYPES];
    const entries = await new Translator().translate(args.entryFile, args.lexicon);

    // Make GraphQL client
    const client = new GraphQLClient(flags.backend, {
      headers: {
        authorization: `Bearer: ${flags.auth}`
      }
    });
    const sdk = getSdk(client);

    // Make request to upload each entry
    for (const entry of entries) {
      await sdk.lexiconUpdateEntry({
        lexiconEntry: {
          findByKey: entry.key,
          ...entry
        }
      });
    }

    console.log('success');
  }
}
